//! AnqWorks 后端服务主入口
//!
//! 实现流程：
//! 1. 加载本地 `.env` 与结构化日志（`tracing`）；
//! 2. 解析并 fail-fast 校验 `Config`（数据库连接串、GitHub OAuth、管理员白名单、JWT 密钥）；
//! 3. 初始化 Supabase PostgreSQL 连接池（`max_connections = 5`）并自动运行 `migrations/` 建表脚本；
//! 4. 初始化进程内只读缓存 `PublicCache` 与共享 `reqwest::Client`，装配 `AppState`；
//! 5. 挂载 `/healthz` 与 `/api/v1/auth/*` 路由，绑定 `0.0.0.0:{PORT}` 启动服务并支持优雅停机。

mod auth;
mod cache;
mod clients;
mod config;
mod db;
mod error;
mod handlers;
mod state;
mod validation;

use std::{net::SocketAddr, sync::Arc};

use axum::{
    Router,
    routing::{get, post},
};
use tower_http::trace::TraceLayer;
use tracing_subscriber::{layer::SubscriberExt, util::SubscriberInitExt};

use crate::{
    cache::{DEFAULT_CACHE_TTL, PublicCache},
    config::Config,
    state::AppState,
};

#[tokio::main]
async fn main() {
    let _ = dotenvy::dotenv();

    tracing_subscriber::registry()
        .with(
            tracing_subscriber::EnvFilter::try_from_default_env()
                .unwrap_or_else(|_| "anqworks_backend=debug,tower_http=info".into()),
        )
        .with(tracing_subscriber::fmt::layer())
        .init();

    let config = match Config::from_env() {
        Ok(cfg) => Arc::new(cfg),
        Err(err) => {
            tracing::error!(error = %err, "加载配置失败，服务终止启动");
            std::process::exit(1);
        }
    };
    tracing::info!(?config, "已加载运行配置");

    let pool = match db::init_pool_and_migrate(&config.database_url).await {
        Ok(pool) => pool,
        Err(err) => {
            tracing::error!(error = %err, "初始化数据库连接池或迁移失败");
            std::process::exit(1);
        }
    };
    tracing::info!("Supabase PostgreSQL 连接与自动迁移完成");

    let http = match clients::build_http_client() {
        Ok(client) => client,
        Err(err) => {
            tracing::error!(error = %err, "初始化外部 HTTP 客户端失败");
            std::process::exit(1);
        }
    };

    let port = config.port;
    let state = AppState {
        pool,
        cache: PublicCache::new(DEFAULT_CACHE_TTL),
        http,
        config,
    };

    let app = Router::new()
        .route("/healthz", get(handlers::health::healthz))
        .route("/api/v1/auth/github", get(handlers::auth::github_login))
        .route(
            "/api/v1/auth/github/callback",
            get(handlers::auth::github_callback),
        )
        .route("/api/v1/auth/me", get(handlers::auth::auth_me))
        .route("/api/v1/auth/logout", post(handlers::auth::logout))
        .with_state(state)
        .layer(TraceLayer::new_for_http());

    let addr = SocketAddr::from(([0, 0, 0, 0], port));
    let listener = match tokio::net::TcpListener::bind(addr).await {
        Ok(l) => l,
        Err(err) => {
            tracing::error!(%addr, error = %err, "绑定监听端口失败");
            std::process::exit(1);
        }
    };

    tracing::info!(%addr, "AnqWorks 后端服务已启动");

    if let Err(err) = axum::serve(listener, app)
        .with_graceful_shutdown(shutdown_signal())
        .await
    {
        tracing::error!(error = %err, "HTTP 服务异常退出");
        std::process::exit(1);
    }
}

/// 监听停机信号，平滑关闭服务
async fn shutdown_signal() {
    let ctrl_c = async {
        if let Err(err) = tokio::signal::ctrl_c().await {
            tracing::warn!(error = %err, "注册 Ctrl+C 信号监听失败");
        }
    };

    #[cfg(unix)]
    let terminate = async {
        match tokio::signal::unix::signal(tokio::signal::unix::SignalKind::terminate()) {
            Ok(mut sig) => {
                sig.recv().await;
            }
            Err(err) => {
                tracing::warn!(error = %err, "注册 SIGTERM 信号监听失败");
            }
        }
    };

    #[cfg(not(unix))]
    let terminate = std::future::pending::<()>();

    tokio::select! {
        _ = ctrl_c => {},
        _ = terminate => {},
    }
    tracing::info!("收到停机信号，正在关闭服务");
}
