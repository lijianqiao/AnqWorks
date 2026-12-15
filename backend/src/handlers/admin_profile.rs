//! 后台站点个人资料管理处理器 (`PUT /api/v1/admin/profile`)
//!
//! 实现流程：
//! 1. 通过 `AdminUser` 校验管理员登录态；
//! 2. 校验基础必填字段并更新 `site_profile` 单行配置；
//! 3. 写入成功后立即调用 `state.cache.invalidate_all()` 刷新前台只读缓存。

use axum::{Json, extract::State};

use crate::{
    auth::guard::AdminUser,
    db,
    error::{AppError, AppResult},
    models::{SiteProfile, UpdateProfileRequest, validate_home_config, validate_payment_methods},
    state::AppState,
};

pub async fn update_profile(
    _admin: AdminUser,
    State(state): State<AppState>,
    Json(req): Json<UpdateProfileRequest>,
) -> AppResult<Json<SiteProfile>> {
    if req.display_name.trim().is_empty() {
        return Err(AppError::BadRequest("display_name 不能为空".to_string()));
    }
    if req.headline.trim().is_empty() {
        return Err(AppError::BadRequest("headline 不能为空".to_string()));
    }
    if let Some(ref methods) = req.payment_methods {
        validate_payment_methods(methods)?;
    }
    if let Some(ref home_cfg) = req.home_config {
        validate_home_config(home_cfg)?;
    }

    let updated = db::profile::update_profile(&state.pool, &req).await?;
    state.cache.invalidate_all().await;
    Ok(Json(updated))
}
