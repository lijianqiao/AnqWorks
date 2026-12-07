//! GitHub OAuth 授权换取用户信息客户端
//!
//! 实现流程：
//! 1. `build_authorize_url`：安全拼接 GitHub OAuth 授权地址（仅申请最小只读权限 `read:user`）；
//! 2. `exchange_code_for_token`：用回调 `code` + `client_id` + `client_secret` 换取临时 `access_token`；
//! 3. `fetch_github_user`：携带临时 token 请求 `GET https://api.github.com/user` 获取数字 `id` 与 `login`，
//!    随后丢弃 GitHub token（不在数据库持久化）。

use chrono::{DateTime, NaiveDate, Utc};
use serde::Deserialize;

use crate::error::{AppError, AppResult};

/// GitHub Release 公开 API 条目
#[derive(Debug, Deserialize)]
pub struct GitHubRelease {
    pub tag_name: String,
    pub html_url: String,
    pub body: Option<String>,
    pub draft: bool,
    pub prerelease: bool,
    pub published_at: Option<DateTime<Utc>>,
    pub created_at: DateTime<Utc>,
}

impl GitHubRelease {
    pub fn effective_date(&self) -> NaiveDate {
        self.published_at.unwrap_or(self.created_at).date_naive()
    }
}

/// GitHub OAuth 用户基本信息
#[derive(Debug, Deserialize)]
pub struct GitHubUser {
    pub id: u64,
    pub login: String,
}

#[derive(Debug, Deserialize)]
struct AccessTokenResponse {
    access_token: Option<String>,
    error: Option<String>,
    error_description: Option<String>,
}

/// 构造 GitHub OAuth 授权跳转 URL
pub fn build_authorize_url(client_id: &str, callback_url: &str, state: &str) -> AppResult<String> {
    let url = reqwest::Url::parse_with_params(
        "https://github.com/login/oauth/authorize",
        &[
            ("client_id", client_id),
            ("redirect_uri", callback_url),
            ("scope", "read:user"),
            ("state", state),
        ],
    )
    .map_err(|e| AppError::Internal(format!("构造 GitHub 授权地址失败: {e}")))?;

    Ok(url.into())
}

/// 用 OAuth 回调 code 换取 GitHub access_token
pub async fn exchange_code_for_token(
    http: &reqwest::Client,
    client_id: &str,
    client_secret: &str,
    callback_url: &str,
    code: &str,
) -> AppResult<String> {
    let resp = http
        .post("https://github.com/login/oauth/access_token")
        .header("Accept", "application/json")
        .json(&serde_json::json!({
            "client_id": client_id,
            "client_secret": client_secret,
            "code": code,
            "redirect_uri": callback_url,
        }))
        .send()
        .await
        .map_err(|e| AppError::Upstream(format!("请求 GitHub Token 接口失败: {e}")))?;

    if !resp.status().is_success() {
        return Err(AppError::Upstream(format!(
            "GitHub Token 接口返回异常状态码: {}",
            resp.status()
        )));
    }

    let body: AccessTokenResponse = resp
        .json()
        .await
        .map_err(|e| AppError::Upstream(format!("解析 GitHub Token 响应失败: {e}")))?;

    if let Some(token) = body.access_token {
        Ok(token)
    } else {
        let reason = body
            .error_description
            .or(body.error)
            .unwrap_or_else(|| "GitHub 未返回 access_token".to_string());
        Err(AppError::Unauthorized(format!("GitHub 授权失败: {reason}")))
    }
}

/// 用临时 access_token 获取 GitHub 用户数字 ID 与用户名
pub async fn fetch_github_user(
    http: &reqwest::Client,
    access_token: &str,
) -> AppResult<GitHubUser> {
    let resp = http
        .get("https://api.github.com/user")
        .bearer_auth(access_token)
        .header("Accept", "application/vnd.github+json")
        .send()
        .await
        .map_err(|e| AppError::Upstream(format!("请求 GitHub 用户信息失败: {e}")))?;

    if !resp.status().is_success() {
        return Err(AppError::Upstream(format!(
            "GitHub 用户接口返回异常状态码: {}",
            resp.status()
        )));
    }

    resp.json::<GitHubUser>()
        .await
        .map_err(|e| AppError::Upstream(format!("解析 GitHub 用户信息失败: {e}")))
}

/// 拉取指定仓库的公开 Releases（最多 20 条，自动过滤草稿）
pub async fn fetch_repo_releases(
    http: &reqwest::Client,
    owner: &str,
    repo: &str,
    optional_token: Option<&str>,
) -> AppResult<Vec<GitHubRelease>> {
    let url = format!("https://api.github.com/repos/{owner}/{repo}/releases?per_page=20");
    let mut req = http
        .get(&url)
        .header("Accept", "application/vnd.github+json");
    if let Some(token) = optional_token {
        req = req.bearer_auth(token);
    }

    let resp = req
        .send()
        .await
        .map_err(|e| AppError::Upstream(format!("拉取 GitHub Releases 失败: {e}")))?;

    if resp.status() == reqwest::StatusCode::NOT_FOUND {
        return Err(AppError::NotFound(format!(
            "未在 GitHub 找到仓库 {owner}/{repo}"
        )));
    }
    if !resp.status().is_success() {
        return Err(AppError::Upstream(format!(
            "GitHub Releases 接口返回异常状态码: {}",
            resp.status()
        )));
    }

    let list: Vec<GitHubRelease> = resp
        .json()
        .await
        .map_err(|e| AppError::Upstream(format!("解析 GitHub Releases 响应失败: {e}")))?;

    Ok(list.into_iter().filter(|r| !r.draft).collect())
}
