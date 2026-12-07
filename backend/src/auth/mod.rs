//! 单人管理员认证核心逻辑（JWT 签发/验签、OAuth state 与 GitHub ID 白名单）
//!
//! 实现流程：
//! 1. OAuth 登录发起时调用 `generate_oauth_state()` 基于操作系统 CSPRNG（UUID v4）
//!    生成 64 位十六进制防 CSRF `state` 令牌；
//! 2. OAuth 回调拿到 GitHub 用户 ID 后，经 `verify_admin_whitelist()` 严格比对环境变量中的
//!    `ADMIN_GITHUB_ID`，非本人直接拒绝（`403 Forbidden`）；
//! 3. 校验通过后签发 HS256 JWT（默认 7 天有效），由 `guard.rs` 在后续后台请求中从
//!    `HttpOnly` Cookie (`anq_session`) 自动解析并验签。

pub mod guard;

use chrono::{Duration, Utc};
use jsonwebtoken::{Algorithm, DecodingKey, EncodingKey, Header, Validation, decode, encode};
use serde::{Deserialize, Serialize};
use uuid::Uuid;

use crate::error::{AppError, AppResult};

/// 管理员会话 Cookie 名称
pub const SESSION_COOKIE_NAME: &str = "anq_session";
/// GitHub OAuth 防 CSRF state 临时 Cookie 名称
pub const OAUTH_STATE_COOKIE_NAME: &str = "anq_oauth_state";
/// 会话有效期（7 天）
pub const SESSION_TTL_SECS: i64 = 7 * 24 * 60 * 60;

/// 写入 JWT 的管理员载荷
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct AdminClaims {
    pub sub: u64,
    pub login: String,
    pub iat: i64,
    pub exp: i64,
}

/// 生成 256-bit 密码学安全随机 OAuth state 令牌（64 位十六进制）
pub fn generate_oauth_state() -> String {
    format!("{}{}", Uuid::new_v4().simple(), Uuid::new_v4().simple())
}

/// 校验回调中的 state 与 Cookie 中保存的 state 一致（常量时间逐字节比对防时序攻击）
pub fn verify_oauth_state(expected: &str, actual: &str) -> bool {
    if expected.is_empty() || expected.len() != actual.len() {
        return false;
    }
    let mut diff = 0u8;
    for (a, b) in expected.bytes().zip(actual.bytes()) {
        diff |= a ^ b;
    }
    diff == 0
}

/// 校验 GitHub 数字 ID 是否匹配唯一管理员白名单
pub fn verify_admin_whitelist(actual_github_id: u64, allowed_admin_id: u64) -> AppResult<()> {
    if actual_github_id == allowed_admin_id {
        Ok(())
    } else {
        Err(AppError::Forbidden(
            "该 GitHub 账号不在站点管理员白名单内".to_string(),
        ))
    }
}

/// 签发管理员会话 HS256 JWT
pub fn issue_session_token(
    github_id: u64,
    login: &str,
    secret: &str,
    ttl_secs: i64,
) -> AppResult<String> {
    let now = Utc::now();
    let exp = now + Duration::seconds(ttl_secs);
    let claims = AdminClaims {
        sub: github_id,
        login: login.to_string(),
        iat: now.timestamp(),
        exp: exp.timestamp(),
    };
    let key = EncodingKey::from_secret(secret.as_bytes())
        .map_err(|e| AppError::Internal(format!("构造 JWT 签名密钥失败: {e}")))?;
    encode(&Header::new(Algorithm::HS256), &claims, &key)
        .map_err(|e| AppError::Internal(format!("签发 JWT 失败: {e}")))
}

/// 验签并解析管理员会话 JWT，同时二次确认 `sub` 仍在白名单内
pub fn verify_session_token(
    token: &str,
    secret: &str,
    allowed_admin_id: u64,
) -> AppResult<AdminClaims> {
    let mut validation = Validation::new(Algorithm::HS256);
    validation.validate_exp = true;

    let key = DecodingKey::from_secret(secret.as_bytes())
        .map_err(|e| AppError::Internal(format!("构造 JWT 验签密钥失败: {e}")))?;
    let data = decode::<AdminClaims>(token, &key, &validation)
        .map_err(|_| AppError::Unauthorized("登录态无效或已过期，请重新登录".to_string()))?;

    verify_admin_whitelist(data.claims.sub, allowed_admin_id)?;
    Ok(data.claims)
}

#[cfg(test)]
mod tests {
    use super::*;

    const TEST_SECRET: &str = "0123456789abcdef0123456789abcdef0123456789abcdef";

    #[test]
    fn jwt_sign_and_verify_roundtrip() {
        let token = issue_session_token(42, "anq", TEST_SECRET, 3600).expect("签发应成功");
        let claims = verify_session_token(&token, TEST_SECRET, 42).expect("验签应通过");
        assert_eq!(claims.sub, 42);
        assert_eq!(claims.login, "anq");
    }

    #[test]
    fn jwt_rejects_wrong_secret() {
        let token = issue_session_token(42, "anq", TEST_SECRET, 3600).expect("签发应成功");
        let err = verify_session_token(&token, "wrong-secret-0123456789abcdef012345", 42)
            .expect_err("错误密钥应验签失败");
        assert!(matches!(err, AppError::Unauthorized(_)));
    }

    #[test]
    fn jwt_rejects_expired_token() {
        // 超过默认 60 秒 leeway
        let token = issue_session_token(42, "anq", TEST_SECRET, -120).expect("签发应成功");
        let err = verify_session_token(&token, TEST_SECRET, 42).expect_err("过期令牌应被拒绝");
        assert!(matches!(err, AppError::Unauthorized(_)));
    }

    #[test]
    fn whitelist_allows_admin_and_rejects_others() {
        assert!(verify_admin_whitelist(10001, 10001).is_ok());
        let err = verify_admin_whitelist(99999, 10001).expect_err("非白名单用户应返回 403");
        assert!(matches!(err, AppError::Forbidden(_)));

        // 即使 JWT 签名合法，若管理员 ID 配置已变更，验签时也会被拦截
        let token = issue_session_token(99999, "stranger", TEST_SECRET, 3600).expect("签发应成功");
        let err2 = verify_session_token(&token, TEST_SECRET, 10001).expect_err("应被白名单拦截");
        assert!(matches!(err2, AppError::Forbidden(_)));
    }

    #[test]
    fn oauth_state_is_unique_and_verified() {
        let s1 = generate_oauth_state();
        let s2 = generate_oauth_state();
        assert_eq!(s1.len(), 64);
        assert_ne!(s1, s2);
        assert!(verify_oauth_state(&s1, &s1));
        assert!(!verify_oauth_state(&s1, &s2));
        assert!(!verify_oauth_state("", ""));
    }
}
