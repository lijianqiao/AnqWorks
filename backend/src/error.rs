//! 统一错误处理与标准 HTTP JSON 响应模块
//!
//! 实现流程：
//! 1. 定义 `AppError` 枚举覆盖参数校验、鉴权、资源不存在、外部服务与数据库异常；
//! 2. 实现 Axum `IntoResponse`，统一映射为 `{ "error": { "code", "message" } }`；
//! 3. 内部数据库与第三方异常只记录服务端日志，不向客户端暴露底层 SQL 或敏感细节。

use axum::{
    Json,
    http::StatusCode,
    response::{IntoResponse, Response},
};
use serde::Serialize;
use thiserror::Error;

/// 应用级统一错误类型
#[derive(Debug, Error)]
pub enum AppError {
    #[error("请求参数错误: {0}")]
    BadRequest(String),

    #[error("未登录或会话已失效: {0}")]
    Unauthorized(String),

    #[error("无管理员权限: {0}")]
    Forbidden(String),

    #[error("资源不存在: {0}")]
    NotFound(String),

    #[error("资源冲突: {0}")]
    Conflict(String),

    #[error("上游服务请求失败: {0}")]
    Upstream(String),

    #[error("数据库操作失败: {0}")]
    Database(#[from] sqlx::Error),

    #[error("服务内部错误: {0}")]
    Internal(String),
}

#[derive(Serialize)]
struct ErrorEnvelope {
    error: ErrorBody,
}

#[derive(Serialize)]
struct ErrorBody {
    code: &'static str,
    message: String,
}

impl IntoResponse for AppError {
    fn into_response(self) -> Response {
        let (status, code, message) = match &self {
            AppError::BadRequest(msg) => (StatusCode::BAD_REQUEST, "BAD_REQUEST", msg.clone()),
            AppError::Unauthorized(msg) => (StatusCode::UNAUTHORIZED, "UNAUTHORIZED", msg.clone()),
            AppError::Forbidden(msg) => (StatusCode::FORBIDDEN, "FORBIDDEN", msg.clone()),
            AppError::NotFound(msg) => (StatusCode::NOT_FOUND, "NOT_FOUND", msg.clone()),
            AppError::Conflict(msg) => (StatusCode::CONFLICT, "CONFLICT", msg.clone()),
            AppError::Upstream(msg) => {
                tracing::error!(error = %msg, "外部上游服务异常");
                (StatusCode::BAD_GATEWAY, "UPSTREAM_ERROR", msg.clone())
            }
            AppError::Database(err) => {
                tracing::error!(error = %err, "数据库查询异常");
                (
                    StatusCode::INTERNAL_SERVER_ERROR,
                    "DATABASE_ERROR",
                    "数据库服务暂不可用，请稍后重试".to_string(),
                )
            }
            AppError::Internal(msg) => {
                tracing::error!(error = %msg, "服务内部异常");
                (
                    StatusCode::INTERNAL_SERVER_ERROR,
                    "INTERNAL_ERROR",
                    "服务内部错误，请稍后重试".to_string(),
                )
            }
        };

        (
            status,
            Json(ErrorEnvelope {
                error: ErrorBody { code, message },
            }),
        )
            .into_response()
    }
}

pub type AppResult<T> = Result<T, AppError>;
