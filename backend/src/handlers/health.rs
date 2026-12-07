//! 健康检查与防休眠探针处理器 (`GET /healthz`)
//!
//! 实现流程：
//! 1. 默认 `GET /healthz` 零开销直接返回 200（供 Cloud Run 容器存活探针）；
//! 2. 传入 `GET /healthz?db=1` 时向 Supabase PostgreSQL 执行一次轻量 `SELECT 1`，
//!    既可验收数据库连通性，也可供 Cloud Scheduler 每周定时防免费库休眠。

use axum::{
    Json,
    extract::{Query, State},
};
use serde::Deserialize;
use serde_json::{Value, json};

use crate::{db, error::AppResult, state::AppState};

#[derive(Debug, Deserialize)]
pub struct HealthQuery {
    pub db: Option<String>,
}

pub async fn healthz(
    State(state): State<AppState>,
    Query(query): Query<HealthQuery>,
) -> AppResult<Json<Value>> {
    let check_db = matches!(query.db.as_deref(), Some("1") | Some("true"));
    if check_db {
        db::ping(&state.pool).await?;
    }

    Ok(Json(json!({
        "status": "ok",
        "service": "anqworks-backend",
        "database": if check_db { "connected" } else { "skipped" }
    })))
}
