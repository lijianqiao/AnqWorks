//! 后台产品、版本更新日志与一键同步 GitHub Releases 处理器
//!
//! 实现流程：
//! 1. 全部接口经 `AdminUser` 鉴权；
//! 2. 产品 CRUD 校验 `slug`、`status` 与可选 `github_repo` 格式；
//! 3. `sync_github_releases` 拉取 GitHub 非草稿 Releases 幂等写入 `releases` 表，
//!    并回写产品的 `latest_version` 与 `download_url`；
//! 4. 所有写操作成功后立即触发 `state.cache.invalidate_all()`。

use axum::{
    Json,
    extract::{Path, State},
    http::StatusCode,
};
use serde_json::{Value, json};
use uuid::Uuid;

use crate::{
    auth::guard::AdminUser,
    clients::github,
    db,
    error::{AppError, AppResult},
    models::{
        AdminProductItem, Product, ProductPricingConfig, Release, SyncGithubResult,
        UpdateProductPricingRequest, UpsertProductRequest, UpsertReleaseRequest,
        validate_pricing_plans, validate_product_status, validate_site_config,
    },
    state::AppState,
    validation::{validate_github_repo, validate_site_subdomain_slug, validate_slug},
};

fn validate_product_req(req: &UpsertProductRequest) -> AppResult<()> {
    let slug = req.slug.trim();
    if req.site_enabled {
        validate_site_subdomain_slug(slug)?;
    } else {
        validate_slug(slug)?;
    }
    if req.name.trim().is_empty() {
        return Err(AppError::BadRequest("产品名称不能为空".to_string()));
    }
    validate_product_status(req.status.trim())?;
    if !req.github_repo.trim().is_empty() {
        validate_github_repo(&req.github_repo)?;
    }
    if let Some(ref cfg) = req.site_config {
        validate_site_config(cfg)?;
    }
    Ok(())
}

/// `GET /api/v1/admin/products`
pub async fn list_products(
    _admin: AdminUser,
    State(state): State<AppState>,
) -> AppResult<Json<Vec<AdminProductItem>>> {
    let list = db::products::list_admin_products(&state.pool).await?;
    Ok(Json(list))
}

/// `POST /api/v1/admin/products`
pub async fn create_product(
    _admin: AdminUser,
    State(state): State<AppState>,
    Json(req): Json<UpsertProductRequest>,
) -> AppResult<(StatusCode, Json<Product>)> {
    validate_product_req(&req)?;
    let created = db::products::create_product(&state.pool, &req).await?;
    state.cache.invalidate_all().await;
    Ok((StatusCode::CREATED, Json(created)))
}

/// `PUT /api/v1/admin/products/{id}`
pub async fn update_product(
    _admin: AdminUser,
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
    Json(req): Json<UpsertProductRequest>,
) -> AppResult<Json<Product>> {
    validate_product_req(&req)?;
    let updated = db::products::update_product(&state.pool, id, &req).await?;
    state.cache.invalidate_all().await;
    Ok(Json(updated))
}

/// `DELETE /api/v1/admin/products/{id}`
pub async fn delete_product(
    _admin: AdminUser,
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
) -> AppResult<Json<Value>> {
    db::products::delete_product(&state.pool, id).await?;
    state.cache.invalidate_all().await;
    Ok(Json(json!({ "ok": true })))
}

/// `GET /api/v1/admin/products/{id}/releases`
pub async fn list_releases(
    _admin: AdminUser,
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
) -> AppResult<Json<Vec<Release>>> {
    let _ = db::products::get_product_by_id(&state.pool, id).await?;
    let releases = db::products::list_releases(&state.pool, id).await?;
    Ok(Json(releases))
}

/// `POST /api/v1/admin/products/{id}/releases`
pub async fn create_release(
    _admin: AdminUser,
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
    Json(req): Json<UpsertReleaseRequest>,
) -> AppResult<(StatusCode, Json<Release>)> {
    if req.version.trim().is_empty() {
        return Err(AppError::BadRequest("版本号不能为空".to_string()));
    }
    let _ = db::products::get_product_by_id(&state.pool, id).await?;
    let created = db::products::create_release(&state.pool, id, &req).await?;
    state.cache.invalidate_all().await;
    Ok((StatusCode::CREATED, Json(created)))
}

/// `PUT /api/v1/admin/products/{id}/releases/{release_id}`
pub async fn update_release(
    _admin: AdminUser,
    State(state): State<AppState>,
    Path((id, release_id)): Path<(Uuid, Uuid)>,
    Json(req): Json<UpsertReleaseRequest>,
) -> AppResult<Json<Release>> {
    if req.version.trim().is_empty() {
        return Err(AppError::BadRequest("版本号不能为空".to_string()));
    }
    let updated = db::products::update_release(&state.pool, id, release_id, &req).await?;
    state.cache.invalidate_all().await;
    Ok(Json(updated))
}

/// `DELETE /api/v1/admin/products/{id}/releases/{release_id}`
pub async fn delete_release(
    _admin: AdminUser,
    State(state): State<AppState>,
    Path((id, release_id)): Path<(Uuid, Uuid)>,
) -> AppResult<Json<Value>> {
    db::products::delete_release(&state.pool, id, release_id).await?;
    state.cache.invalidate_all().await;
    Ok(Json(json!({ "ok": true })))
}

/// `POST /api/v1/admin/products/{id}/sync-github`
pub async fn sync_github_releases(
    _admin: AdminUser,
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
) -> AppResult<Json<SyncGithubResult>> {
    let product = db::products::get_product_by_id(&state.pool, id).await?;
    if product.github_repo.trim().is_empty() {
        return Err(AppError::BadRequest(
            "请先为该产品配置 github_repo（格式 owner/repo）".to_string(),
        ));
    }

    let (owner, repo) = validate_github_repo(&product.github_repo)?;
    let gh_releases = github::fetch_repo_releases(
        &state.http,
        owner,
        repo,
        state.config.github_token.as_deref(),
    )
    .await?;

    let mut latest_version: Option<String> = None;
    let mut download_url: Option<String> = None;

    for rel in &gh_releases {
        let body = rel.body.as_deref().unwrap_or("");
        db::products::upsert_release_from_github(
            &state.pool,
            product.id,
            rel.tag_name.trim(),
            rel.effective_date(),
            body,
            rel.html_url.trim(),
        )
        .await?;

        if latest_version.is_none() && !rel.prerelease {
            latest_version = Some(rel.tag_name.trim().to_string());
            download_url = Some(rel.html_url.trim().to_string());
        }
    }

    // 若全部为 prerelease，退而取最新一条
    if latest_version.is_none() {
        if let Some(first) = gh_releases.first() {
            latest_version = Some(first.tag_name.trim().to_string());
            download_url = Some(first.html_url.trim().to_string());
        }
    }

    if let (Some(ver), Some(url)) = (&latest_version, &download_url) {
        db::products::update_product_latest_release(&state.pool, product.id, ver, url).await?;
    }

    state.cache.invalidate_all().await;

    Ok(Json(SyncGithubResult {
        synced_count: gh_releases.len(),
        latest_version,
        download_url,
    }))
}

/// `GET /api/v1/admin/products/{id}/pricing`
pub async fn get_product_pricing(
    _admin: AdminUser,
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
) -> AppResult<Json<ProductPricingConfig>> {
    let config = db::products::get_product_pricing(&state.pool, id).await?;
    Ok(Json(config))
}

/// `PUT /api/v1/admin/products/{id}/pricing`
pub async fn update_product_pricing(
    _admin: AdminUser,
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
    Json(req): Json<UpdateProductPricingRequest>,
) -> AppResult<Json<ProductPricingConfig>> {
    validate_pricing_plans(&req.plans)?;
    let updated = db::products::replace_product_pricing(&state.pool, id, &req).await?;
    state.cache.invalidate_all().await;
    Ok(Json(updated))
}
