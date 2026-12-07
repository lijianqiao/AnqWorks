//! AnqWorks 后端服务入口（Stage 1 最小可运行骨架）
//!
//! 实现流程：
//! 1. 加载本地 `.env`（若存在）并初始化 `tracing` 结构化日志；
//! 2. 读取监听端口 `PORT`（Cloud Run 会自动注入，本地默认 `8080`）；
//! 3. 装配 Axum 路由并挂载 `GET /healthz` 存活探针与请求追踪中间件；
//! 4. 绑定 `0.0.0.0:{PORT}` 启动 HTTP 服务，并监听 Ctrl+C / SIGTERM 优雅停机。
//!
//! 后续在 Stage 2 / Stage 3 中，将在此接入 Supabase PostgreSQL 连接池（`sqlx`）、
//! 进程内只读缓存、GitHub OAuth 单人鉴权及全部业务 API。

use std::net::SocketAddr;

use axum::{Json, Router, routing::get};
use serde_json::{Value, json};
use tower_http::trace::TraceLayer;
use tracing_subscriber::{layer::SubscriberExt, util::SubscriberInitExt};

#[tokio::main]
async fn main() {
    // 加载本地 .env（生产环境通过环境变量/Secret Manager 注入，文件不存在时静默忽略）
    let _ = dotenvy::dotenv();

    tracing_subscriber::registry()
        .with(
            tracing_subscriber::EnvFilter::try_from_default_env()
                .unwrap_or_else(|_| "anqworks_backend=debug,tower_http=info".into()),
        )
        .with(tracing_subscriber::fmt::layer())
        .init();

    let port: u16 = std::env::var("PORT")
        .ok()
        .and_then(|v| v.parse().ok())
        .unwrap_or(8080);
    let addr = SocketAddr::from(([0, 0, 0, 0], port));

    let app = Router::new()
        .route("/healthz", get(healthz))
        .layer(TraceLayer::new_for_http());

    let listener = match tokio::net::TcpListener::bind(addr).await {
        Ok(l) => l,
        Err(err) => {
            tracing::error!(%addr, error = %err, "绑定监听端口失败");
            std::process::exit(1);
        }
    };

    tracing::info!(%addr, "AnqWorks 后端骨架已启动");

    if let Err(err) = axum::serve(listener, app)
        .with_graceful_shutdown(shutdown_signal())
        .await
    {
        tracing::error!(error = %err, "HTTP 服务运行异常退出");
        std::process::exit(1);
    }
}

/// 存活探针接口（Cloud Run 健康检查及本地联通验证）
async fn healthz() -> Json<Value> {
    Json(json!({
        "status": "ok",
        "service": "anqworks-backend"
    }))
}

/// 监听系统停机信号，确保正在处理的请求平滑结束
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
