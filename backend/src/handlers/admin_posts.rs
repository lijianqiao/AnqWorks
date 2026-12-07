//! 后台文章与动态随笔管理处理器
//!
//! 实现流程：
//! 1. 全部接口经 `AdminUser` 鉴权；
//! 2. 发布 `note`（随笔）时若未手填 `slug`，自动调用 `generate_note_slug()` 生成；
//!    若未填 `title`，以正文前 28 个字符兜底，做到像苹果备忘录一样顺手速记；
//! 3. 写操作成功后统一调用 `state.cache.invalidate_all()` 实时刷新前台。

use axum::{
    Json,
    extract::{Path, Query, State},
    http::StatusCode,
};
use serde::Deserialize;
use serde_json::{Value, json};
use uuid::Uuid;

use crate::{
    auth::guard::AdminUser,
    db,
    error::{AppError, AppResult},
    models::{Post, UpsertPostRequest, generate_note_slug, validate_post_kind},
    state::AppState,
    validation::validate_slug,
};

#[derive(Debug, Deserialize)]
pub struct AdminPostsQuery {
    pub kind: Option<String>,
}

fn prepare_post_slug_and_validate(req: &mut UpsertPostRequest) -> AppResult<String> {
    validate_post_kind(req.kind.trim())?;

    if req.kind == "note" && req.title.trim().is_empty() {
        let fallback: String = req.content_md.trim().chars().take(28).collect();
        req.title = if fallback.is_empty() {
            "随笔".to_string()
        } else {
            fallback
        };
    }

    if req.title.trim().is_empty() {
        return Err(AppError::BadRequest("标题不能为空".to_string()));
    }

    let slug = if req.slug.trim().is_empty() {
        if req.kind == "note" {
            generate_note_slug()
        } else {
            return Err(AppError::BadRequest("长文必须填写 slug".to_string()));
        }
    } else {
        let s = req.slug.trim().to_string();
        validate_slug(&s)?;
        s
    };

    Ok(slug)
}

/// `GET /api/v1/admin/posts`
pub async fn list_posts(
    _admin: AdminUser,
    State(state): State<AppState>,
    Query(query): Query<AdminPostsQuery>,
) -> AppResult<Json<Vec<Post>>> {
    let kind = query
        .kind
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty());
    if let Some(k) = kind {
        validate_post_kind(k)?;
    }
    let posts = db::posts::list_admin_posts(&state.pool, kind).await?;
    Ok(Json(posts))
}

/// `POST /api/v1/admin/posts`
pub async fn create_post(
    _admin: AdminUser,
    State(state): State<AppState>,
    Json(mut req): Json<UpsertPostRequest>,
) -> AppResult<(StatusCode, Json<Post>)> {
    let slug = prepare_post_slug_and_validate(&mut req)?;
    let created = db::posts::create_post(&state.pool, &slug, &req).await?;
    state.cache.invalidate_all().await;
    Ok((StatusCode::CREATED, Json(created)))
}

/// `PUT /api/v1/admin/posts/{id}`
pub async fn update_post(
    _admin: AdminUser,
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
    Json(mut req): Json<UpsertPostRequest>,
) -> AppResult<Json<Post>> {
    let slug = prepare_post_slug_and_validate(&mut req)?;
    let updated = db::posts::update_post(&state.pool, id, &slug, &req).await?;
    state.cache.invalidate_all().await;
    Ok(Json(updated))
}

/// `DELETE /api/v1/admin/posts/{id}`
pub async fn delete_post(
    _admin: AdminUser,
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
) -> AppResult<Json<Value>> {
    db::posts::delete_post(&state.pool, id).await?;
    state.cache.invalidate_all().await;
    Ok(Json(json!({ "ok": true })))
}
