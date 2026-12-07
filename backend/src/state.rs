//! Axum 共享应用状态 (`AppState`)
//!
//! 实现流程：
//! 将全局共享的数据库连接池、进程内只读缓存、HTTP 客户端与只读配置统一收敛到 `AppState`，
//! 通过 `Arc` 廉价克隆注入到所有路由 handler 与鉴权提取器中。

use std::sync::Arc;

use sqlx::PgPool;

use crate::{cache::PublicCache, config::Config};

#[derive(Clone)]
pub struct AppState {
    pub pool: PgPool,
    pub cache: PublicCache,
    pub http: reqwest::Client,
    pub config: Arc<Config>,
}
