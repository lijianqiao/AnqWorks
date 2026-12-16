//! 前台公开只读接口处理器（全部接入进程内 `PublicCache`）
//!
//! 实现流程：
//! 1. 优先按规范化缓存键从 `state.cache` 读取未过期的 JSON 响应，命中即 <5ms 返回；
//! 2. 缓存未命中时查询 Supabase PostgreSQL，将结果写入缓存（TTL 300s）并返回；
//! 3. 任何后台写接口修改数据时都会调用 `state.cache.invalidate_all()` 立即失效。

use axum::{
    Json,
    extract::{Path, Query, State},
};
use serde::Deserialize;
use serde_json::{Value, to_value};

use crate::{
    db,
    error::{AppError, AppResult},
    models::validate_post_kind,
    state::AppState,
};

#[derive(Debug, Deserialize)]
pub struct PublicPostsQuery {
    pub kind: Option<String>,
    pub tag: Option<String>,
    pub limit: Option<i64>,
    pub offset: Option<i64>,
}

/// `GET /api/v1/profile`
pub async fn get_profile(State(state): State<AppState>) -> AppResult<Json<Value>> {
    const KEY: &str = "public:profile";
    if let Some(hit) = state.cache.get(KEY).await {
        return Ok(Json(hit));
    }
    let profile = db::profile::get_profile(&state.pool).await?;
    let val = to_value(&profile).map_err(|e| AppError::Internal(e.to_string()))?;
    state.cache.set(KEY, val.clone()).await;
    Ok(Json(val))
}

/// `GET /api/v1/products`
pub async fn list_products(State(state): State<AppState>) -> AppResult<Json<Value>> {
    const KEY: &str = "public:products";
    if let Some(hit) = state.cache.get(KEY).await {
        return Ok(Json(hit));
    }
    let products = db::products::list_public_products(&state.pool).await?;
    let val = to_value(&products).map_err(|e| AppError::Internal(e.to_string()))?;
    state.cache.set(KEY, val.clone()).await;
    Ok(Json(val))
}

/// `GET /api/v1/products/{slug}`
pub async fn get_product_detail(
    State(state): State<AppState>,
    Path(slug): Path<String>,
) -> AppResult<Json<Value>> {
    let key = format!("public:product:{slug}");
    if let Some(hit) = state.cache.get(&key).await {
        return Ok(Json(hit));
    }
    let detail = db::products::get_public_product_by_slug(&state.pool, &slug).await?;
    let val = to_value(&detail).map_err(|e| AppError::Internal(e.to_string()))?;
    state.cache.set(key, val.clone()).await;
    Ok(Json(val))
}

/// `GET /api/v1/posts`
pub async fn list_posts(
    State(state): State<AppState>,
    Query(query): Query<PublicPostsQuery>,
) -> AppResult<Json<Value>> {
    let kind = query
        .kind
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty());
    if let Some(k) = kind {
        validate_post_kind(k)?;
    }
    let tag = query
        .tag
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty());
    let limit = query.limit.unwrap_or(20).clamp(1, 100);
    let offset = query.offset.unwrap_or(0).max(0);

    let key = format!(
        "public:posts:{}:{}:{}:{}",
        kind.unwrap_or("all"),
        tag.unwrap_or(""),
        limit,
        offset
    );
    if let Some(hit) = state.cache.get(&key).await {
        return Ok(Json(hit));
    }

    let posts = db::posts::list_public_posts(&state.pool, kind, tag, limit, offset).await?;
    let val = to_value(&posts).map_err(|e| AppError::Internal(e.to_string()))?;
    state.cache.set(key, val.clone()).await;
    Ok(Json(val))
}

/// `GET /api/v1/posts/{slug}`
pub async fn get_post_detail(
    State(state): State<AppState>,
    Path(slug): Path<String>,
) -> AppResult<Json<Value>> {
    let key = format!("public:post:{slug}");
    if let Some(hit) = state.cache.get(&key).await {
        return Ok(Json(hit));
    }
    let post = db::posts::get_public_post_by_slug(&state.pool, &slug).await?;
    let val = to_value(&post).map_err(|e| AppError::Internal(e.to_string()))?;
    state.cache.set(key, val.clone()).await;
    Ok(Json(val))
}

/// `GET /api/v1/products/{slug}/docs`
pub async fn list_product_docs(
    State(state): State<AppState>,
    Path(slug): Path<String>,
) -> AppResult<Json<Value>> {
    let key = format!("public:product_docs:{slug}");
    if let Some(hit) = state.cache.get(&key).await {
        return Ok(Json(hit));
    }
    let docs = db::docs::list_public_docs_by_product_slug(&state.pool, &slug).await?;
    let val = to_value(&docs).map_err(|e| AppError::Internal(e.to_string()))?;
    state.cache.set(key, val.clone()).await;
    Ok(Json(val))
}

/// `GET /api/v1/products/{slug}/docs/{doc_slug}`
pub async fn get_product_doc_detail(
    State(state): State<AppState>,
    Path((slug, doc_slug)): Path<(String, String)>,
) -> AppResult<Json<Value>> {
    let key = format!("public:product_doc:{slug}:{doc_slug}");
    if let Some(hit) = state.cache.get(&key).await {
        return Ok(Json(hit));
    }
    let doc = db::docs::get_public_doc_by_slug(&state.pool, &slug, &doc_slug).await?;
    let val = to_value(&doc).map_err(|e| AppError::Internal(e.to_string()))?;
    state.cache.set(key, val.clone()).await;
    Ok(Json(val))
}
