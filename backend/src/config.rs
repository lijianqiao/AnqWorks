//! 集中配置加载模块
//!
//! 实现流程：
//! 1. 在服务启动阶段统一从环境变量读取全部运行参数与密钥（本地由 `dotenvy` 注入，
//!    生产环境由 Cloud Run / Secret Manager 注入）；
//! 2. 对必填项（数据库连接串、GitHub OAuth 参数、管理员白名单 ID、JWT 密钥等）执行
//!    启动期 fail-fast 校验，避免带错误配置上线后才在运行时报错；
//! 3. `Debug` 实现对敏感字段脱敏，防止日志或错误输出泄露明文密钥。

use std::{env, fmt};

use thiserror::Error;

/// 配置加载错误
#[derive(Debug, Error)]
pub enum ConfigError {
    #[error("缺少必填环境变量: {0}")]
    Missing(&'static str),
    #[error("环境变量 {key} 格式不合法: {reason}")]
    Invalid { key: &'static str, reason: String },
}

/// 后端全局配置（只读共享）
#[derive(Clone)]
pub struct Config {
    pub port: u16,
    pub is_production: bool,
    pub frontend_origin: String,
    pub database_url: String,
    pub supabase_url: String,
    pub supabase_service_role_key: String,
    pub supabase_storage_bucket: String,
    pub github_client_id: String,
    pub github_client_secret: String,
    pub github_callback_url: String,
    pub admin_github_id: u64,
    pub jwt_secret: String,
    pub github_token: Option<String>,
}

impl fmt::Debug for Config {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.debug_struct("Config")
            .field("port", &self.port)
            .field("is_production", &self.is_production)
            .field("frontend_origin", &self.frontend_origin)
            .field("database_url", &"<redacted>")
            .field("supabase_url", &self.supabase_url)
            .field("supabase_service_role_key", &"<redacted>")
            .field("supabase_storage_bucket", &self.supabase_storage_bucket)
            .field("github_client_id", &self.github_client_id)
            .field("github_client_secret", &"<redacted>")
            .field("github_callback_url", &self.github_callback_url)
            .field("admin_github_id", &self.admin_github_id)
            .field("jwt_secret", &"<redacted>")
            .field("has_github_token", &self.github_token.is_some())
            .finish()
    }
}

impl Config {
    /// 从当前进程环境变量加载并校验配置
    pub fn from_env() -> Result<Self, ConfigError> {
        let port = match env::var("PORT") {
            Ok(v) if !v.trim().is_empty() => {
                v.trim().parse::<u16>().map_err(|_| ConfigError::Invalid {
                    key: "PORT",
                    reason: "必须为 0-65535 的端口号".to_string(),
                })?
            }
            _ => 8080,
        };

        let app_env = env::var("APP_ENV").unwrap_or_else(|_| "development".to_string());
        let is_production = app_env.eq_ignore_ascii_case("production");

        let frontend_origin = env::var("FRONTEND_ORIGIN")
            .ok()
            .filter(|v| !v.trim().is_empty())
            .unwrap_or_else(|| "http://localhost:3000".to_string())
            .trim_end_matches('/')
            .to_string();

        let database_url = required_var("DATABASE_URL")?;
        let supabase_url = required_var("SUPABASE_URL")?
            .trim_end_matches('/')
            .to_string();
        let supabase_service_role_key = required_var("SUPABASE_SERVICE_ROLE_KEY")?;
        let supabase_storage_bucket = env::var("SUPABASE_STORAGE_BUCKET")
            .ok()
            .filter(|v| !v.trim().is_empty())
            .unwrap_or_else(|| "anqworks-assets".to_string());

        let github_client_id = required_var("GITHUB_CLIENT_ID")?;
        let github_client_secret = required_var("GITHUB_CLIENT_SECRET")?;
        let github_callback_url = required_var("GITHUB_CALLBACK_URL")?;

        let admin_github_id_raw = required_var("ADMIN_GITHUB_ID")?;
        let admin_github_id =
            admin_github_id_raw
                .parse::<u64>()
                .map_err(|_| ConfigError::Invalid {
                    key: "ADMIN_GITHUB_ID",
                    reason: "必须为纯数字 GitHub User ID".to_string(),
                })?;

        let jwt_secret = required_var("JWT_SECRET")?;
        if jwt_secret.len() < 32 {
            return Err(ConfigError::Invalid {
                key: "JWT_SECRET",
                reason: "长度不得少于 32 字符".to_string(),
            });
        }

        let github_token = env::var("GITHUB_TOKEN")
            .ok()
            .map(|v| v.trim().to_string())
            .filter(|v| !v.is_empty());

        Ok(Self {
            port,
            is_production,
            frontend_origin,
            database_url,
            supabase_url,
            supabase_service_role_key,
            supabase_storage_bucket,
            github_client_id,
            github_client_secret,
            github_callback_url,
            admin_github_id,
            jwt_secret,
            github_token,
        })
    }
}

fn required_var(key: &'static str) -> Result<String, ConfigError> {
    match env::var(key) {
        Ok(v) if !v.trim().is_empty() => Ok(v.trim().to_string()),
        _ => Err(ConfigError::Missing(key)),
    }
}
