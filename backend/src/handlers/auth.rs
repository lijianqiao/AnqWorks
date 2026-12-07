//! 单人 GitHub OAuth 认证接口处理器
//!
//! 实现流程：
//! - `GET /api/v1/auth/github`：生成随机 state 写入短期 HttpOnly Cookie 并跳转 GitHub 授权页；
//! - `GET /api/v1/auth/github/callback`：核验 state、换取 GitHub 用户 ID、比对白名单，
//!   校验通过后签发 7 天 JWT 写入 `anq_session` Cookie 并跳回 `/admin`；
//! - `GET /api/v1/auth/me`：通过 `AdminUser` 提取器返回当前登录态；
//! - `POST /api/v1/auth/logout`：清除 `anq_session` Cookie。

use axum::{
    Json,
    extract::{Query, State},
    response::{IntoResponse, Redirect},
};
use axum_extra::extract::cookie::{Cookie, CookieJar, SameSite};
use serde::Deserialize;
use serde_json::{Value, json};
use time::Duration;

use crate::{
    auth::{
        OAUTH_STATE_COOKIE_NAME, SESSION_COOKIE_NAME, SESSION_TTL_SECS, generate_oauth_state,
        guard::AdminUser, issue_session_token, verify_admin_whitelist, verify_oauth_state,
    },
    clients::github,
    error::{AppError, AppResult},
    state::AppState,
};

#[derive(Debug, Deserialize)]
pub struct CallbackQuery {
    pub code: Option<String>,
    pub state: Option<String>,
    pub error: Option<String>,
}

/// 发起 GitHub OAuth 登录
pub async fn github_login(
    State(state): State<AppState>,
    jar: CookieJar,
) -> AppResult<impl IntoResponse> {
    let oauth_state = generate_oauth_state();
    let authorize_url = github::build_authorize_url(
        &state.config.github_client_id,
        &state.config.github_callback_url,
        &oauth_state,
    )?;

    let state_cookie = Cookie::build((OAUTH_STATE_COOKIE_NAME, oauth_state))
        .path("/")
        .http_only(true)
        .same_site(SameSite::Lax)
        .secure(state.config.is_production)
        .max_age(Duration::seconds(300))
        .build();

    Ok((jar.add(state_cookie), Redirect::temporary(&authorize_url)))
}

/// GitHub OAuth 回调处理：验 state -> 换 token -> 查用户 ID -> 校验单人白名单 -> 签发会话 Cookie
pub async fn github_callback(
    State(state): State<AppState>,
    jar: CookieJar,
    Query(query): Query<CallbackQuery>,
) -> AppResult<impl IntoResponse> {
    if let Some(err) = query.error {
        return Err(AppError::Unauthorized(format!(
            "用户取消或 GitHub 授权拒绝: {err}"
        )));
    }

    let code = query
        .code
        .filter(|v| !v.trim().is_empty())
        .ok_or_else(|| AppError::BadRequest("缺少 OAuth 回调 code 参数".to_string()))?;
    let actual_state = query
        .state
        .filter(|v| !v.trim().is_empty())
        .ok_or_else(|| AppError::BadRequest("缺少 OAuth 回调 state 参数".to_string()))?;

    let expected_state = jar
        .get(OAUTH_STATE_COOKIE_NAME)
        .map(|c| c.value().to_string())
        .ok_or_else(|| {
            AppError::Unauthorized("登录状态 Cookie 缺失或已过期，请重新发起登录".to_string())
        })?;

    if !verify_oauth_state(&expected_state, &actual_state) {
        return Err(AppError::Unauthorized(
            "OAuth state 校验不匹配，疑似跨站请求".to_string(),
        ));
    }

    // 换取临时 GitHub access_token 并查询用户信息
    let access_token = github::exchange_code_for_token(
        &state.http,
        &state.config.github_client_id,
        &state.config.github_client_secret,
        &state.config.github_callback_url,
        &code,
    )
    .await?;

    let gh_user = github::fetch_github_user(&state.http, &access_token).await?;

    // 严格校验单人管理员白名单
    verify_admin_whitelist(gh_user.id, state.config.admin_github_id)?;

    let jwt = issue_session_token(
        gh_user.id,
        &gh_user.login,
        &state.config.jwt_secret,
        SESSION_TTL_SECS,
    )?;

    let clear_state_cookie = Cookie::build((OAUTH_STATE_COOKIE_NAME, ""))
        .path("/")
        .http_only(true)
        .same_site(SameSite::Lax)
        .secure(state.config.is_production)
        .max_age(Duration::ZERO)
        .build();

    let session_cookie = Cookie::build((SESSION_COOKIE_NAME, jwt))
        .path("/")
        .http_only(true)
        .same_site(SameSite::Lax)
        .secure(state.config.is_production)
        .max_age(Duration::seconds(SESSION_TTL_SECS))
        .build();

    let jar = jar.add(clear_state_cookie).add(session_cookie);
    tracing::info!(login = %gh_user.login, "管理员 GitHub OAuth 登录成功");

    Ok((jar, Redirect::temporary("/admin")))
}

/// 查询当前管理员登录态
pub async fn auth_me(admin: AdminUser) -> Json<Value> {
    Json(json!({
        "authenticated": true,
        "github_id": admin.github_id,
        "login": admin.login
    }))
}

/// 退出登录：清除会话 Cookie
pub async fn logout(State(state): State<AppState>, jar: CookieJar) -> impl IntoResponse {
    let clear_cookie = Cookie::build((SESSION_COOKIE_NAME, ""))
        .path("/")
        .http_only(true)
        .same_site(SameSite::Lax)
        .secure(state.config.is_production)
        .max_age(Duration::ZERO)
        .build();

    (jar.add(clear_cookie), Json(json!({ "ok": true })))
}
