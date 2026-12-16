//! 后台产品文档管理处理器 (`/api/v1/admin/products/{id}/docs`)
//!
//! 实现流程：
//! 1. 全部接口受 `AdminUser` 鉴权并先校验所属产品存在；
//! 2. 写入前统一校验文档 `slug` 格式与标题非空；
//! 3. 增删改成功后立即调用 `state.cache.invalidate_all()` 刷新前台只读缓存。

use axum::{
    Json,
    extract::{Path, State},
    http::StatusCode,
};
use serde_json::{Value, json};
use uuid::Uuid;

use crate::{
    auth::guard::AdminUser,
    db,
    error::{AppError, AppResult},
    models::{ProductDoc, UpsertProductDocRequest},
    state::AppState,
    validation::validate_slug,
};

fn validate_doc_req(req: &UpsertProductDocRequest) -> AppResult<()> {
    validate_slug(req.slug.trim())?;
    if req.title.trim().is_empty() {
        return Err(AppError::BadRequest("文档标题不能为空".to_string()));
    }
    if req.category.trim().chars().count() > 40 {
        return Err(AppError::BadRequest(
            "文档分类名称不能超过 40 个字符".to_string(),
        ));
    }
    Ok(())
}

/// `GET /api/v1/admin/products/{id}/docs`
pub async fn list_docs(
    _admin: AdminUser,
    State(state): State<AppState>,
    Path(product_id): Path<Uuid>,
) -> AppResult<Json<Vec<ProductDoc>>> {
    let _ = db::products::get_product_by_id(&state.pool, product_id).await?;
    let docs = db::docs::list_admin_docs(&state.pool, product_id).await?;
    Ok(Json(docs))
}

/// `POST /api/v1/admin/products/{id}/docs`
pub async fn create_doc(
    _admin: AdminUser,
    State(state): State<AppState>,
    Path(product_id): Path<Uuid>,
    Json(req): Json<UpsertProductDocRequest>,
) -> AppResult<(StatusCode, Json<ProductDoc>)> {
    validate_doc_req(&req)?;
    let _ = db::products::get_product_by_id(&state.pool, product_id).await?;
    let created = db::docs::create_doc(&state.pool, product_id, &req).await?;
    state.cache.invalidate_all().await;
    Ok((StatusCode::CREATED, Json(created)))
}

/// `PUT /api/v1/admin/products/{id}/docs/{doc_id}`
pub async fn update_doc(
    _admin: AdminUser,
    State(state): State<AppState>,
    Path((product_id, doc_id)): Path<(Uuid, Uuid)>,
    Json(req): Json<UpsertProductDocRequest>,
) -> AppResult<Json<ProductDoc>> {
    validate_doc_req(&req)?;
    let _ = db::products::get_product_by_id(&state.pool, product_id).await?;
    let updated = db::docs::update_doc(&state.pool, product_id, doc_id, &req).await?;
    state.cache.invalidate_all().await;
    Ok(Json(updated))
}

/// `DELETE /api/v1/admin/products/{id}/docs/{doc_id}`
pub async fn delete_doc(
    _admin: AdminUser,
    State(state): State<AppState>,
    Path((product_id, doc_id)): Path<(Uuid, Uuid)>,
) -> AppResult<Json<Value>> {
    db::docs::delete_doc(&state.pool, product_id, doc_id).await?;
    state.cache.invalidate_all().await;
    Ok(Json(json!({ "ok": true })))
}
