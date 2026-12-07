//! Axum 管理员鉴权提取器 (`AdminUser`)
//!
//! 实现流程：
//! 1. 后台管理路由只需在 handler 参数中声明 `admin: AdminUser`；
//! 2. 请求到达时自动读取 `CookieJar` 中的 `anq_session`；
//! 3. 调用 `verify_session_token` 校验 HS256 JWT 与 `ADMIN_GITHUB_ID` 白名单，
//!    不通过则直接短路返回 `401` 或 `403` 标准 JSON 错误。

use axum::extract::FromRequestParts;
use axum::http::request::Parts;
use axum_extra::extract::CookieJar;

use crate::{
    auth::{SESSION_COOKIE_NAME, verify_session_token},
    error::AppError,
    state::AppState,
};

/// 已通过单人白名单鉴权的管理员身份
#[derive(Debug, Clone)]
pub struct AdminUser {
    pub github_id: u64,
    pub login: String,
}

impl FromRequestParts<AppState> for AdminUser {
    type Rejection = AppError;

    async fn from_request_parts(
        parts: &mut Parts,
        state: &AppState,
    ) -> Result<Self, Self::Rejection> {
        let jar = CookieJar::from_headers(&parts.headers);
        let cookie = jar
            .get(SESSION_COOKIE_NAME)
            .ok_or_else(|| AppError::Unauthorized("请先通过 GitHub 登录管理员账号".to_string()))?;

        let claims = verify_session_token(
            cookie.value(),
            &state.config.jwt_secret,
            state.config.admin_github_id,
        )?;

        Ok(Self {
            github_id: claims.sub,
            login: claims.login,
        })
    }
}
