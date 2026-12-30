//! AnqWorks 后端服务主入口
//!
//! 实现流程：
//! 1. 加载本地 `.env` 与结构化日志（`tracing`）；
//! 2. 解析并 fail-fast 校验 `Config`（数据库连接串、GitHub OAuth、管理员白名单、JWT 密钥）；
//! 3. 初始化 Supabase PostgreSQL 连接池（`max_connections = 5`）并自动运行 `migrations/` 建表脚本；
//! 4. 初始化进程内只读缓存 `PublicCache` 与共享 `reqwest::Client`，装配 `AppState`；
//! 5. 挂载公开只读 API、认证 API 与管理员写 API（上传路由放宽请求体上限至 16MB，支持 ≤15MB 演示视频），
//!    绑定 `0.0.0.0:{PORT}` 启动服务并支持优雅停机。

mod auth;
mod cache;
mod clients;
mod config;
mod db;
mod error;
mod handlers;
mod models;
mod state;
mod validation;

use std::{net::SocketAddr, sync::Arc};

use axum::{
    Router,
    extract::DefaultBodyLimit,
    routing::{get, post, put},
};
use tower_http::trace::TraceLayer;
use tracing_subscriber::{layer::SubscriberExt, util::SubscriberInitExt};

use crate::{
    cache::{DEFAULT_CACHE_TTL, PublicCache},
    config::Config,
    state::AppState,
};

/// 单次上传请求体上限（16MB，覆盖 15MB 演示视频与 multipart 头部开销）
const UPLOAD_BODY_LIMIT_BYTES: usize = 16 * 1024 * 1024;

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

    let upload_route = Router::new()
        .route(
            "/api/v1/admin/upload",
            post(handlers::admin_upload::upload_asset),
        )
        .layer(DefaultBodyLimit::max(UPLOAD_BODY_LIMIT_BYTES));

    let app = Router::new()
        // 探活
        .route("/healthz", get(handlers::health::healthz))
        // 公开只读接口（命中进程内 PublicCache）
        .route("/api/v1/profile", get(handlers::public::get_profile))
        .route("/api/v1/products", get(handlers::public::list_products))
        .route(
            "/api/v1/products/{slug}",
            get(handlers::public::get_product_detail),
        )
        .route(
            "/api/v1/products/{slug}/docs",
            get(handlers::public::list_product_docs),
        )
        .route(
            "/api/v1/products/{slug}/docs/{doc_slug}",
            get(handlers::public::get_product_doc_detail),
        )
        .route("/api/v1/posts", get(handlers::public::list_posts))
        .route(
            "/api/v1/posts/{slug}",
            get(handlers::public::get_post_detail),
        )
        // 单人 GitHub OAuth 认证接口
        .route("/api/v1/auth/github", get(handlers::auth::github_login))
        .route(
            "/api/v1/auth/github/callback",
            get(handlers::auth::github_callback),
        )
        .route("/api/v1/auth/me", get(handlers::auth::auth_me))
        .route("/api/v1/auth/logout", post(handlers::auth::logout))
        // 后台管理写接口（受 AdminUser 鉴权，写后自动清缓存）
        .route(
            "/api/v1/admin/profile",
            put(handlers::admin_profile::update_profile),
        )
        .route(
            "/api/v1/admin/products",
            get(handlers::admin_products::list_products)
                .post(handlers::admin_products::create_product),
        )
        .route(
            "/api/v1/admin/products/{id}",
            put(handlers::admin_products::update_product)
                .delete(handlers::admin_products::delete_product),
        )
        .route(
            "/api/v1/admin/products/{id}/releases",
            get(handlers::admin_products::list_releases)
                .post(handlers::admin_products::create_release),
        )
        .route(
            "/api/v1/admin/products/{id}/releases/{release_id}",
            put(handlers::admin_products::update_release)
                .delete(handlers::admin_products::delete_release),
        )
        .route(
            "/api/v1/admin/products/{id}/sync-github",
            post(handlers::admin_products::sync_github_releases),
        )
        .route(
            "/api/v1/admin/products/{id}/pricing",
            get(handlers::admin_products::get_product_pricing)
                .put(handlers::admin_products::update_product_pricing),
        )
        .route(
            "/api/v1/admin/products/{id}/docs",
            get(handlers::admin_docs::list_docs).post(handlers::admin_docs::create_doc),
        )
        .route(
            "/api/v1/admin/products/{id}/docs/{doc_id}",
            put(handlers::admin_docs::update_doc).delete(handlers::admin_docs::delete_doc),
        )
        .route(
            "/api/v1/admin/posts",
            get(handlers::admin_posts::list_posts).post(handlers::admin_posts::create_post),
        )
        .route(
            "/api/v1/admin/posts/{id}",
            put(handlers::admin_posts::update_post).delete(handlers::admin_posts::delete_post),
        )
        .merge(upload_route)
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
