//! PostgreSQL 连接池、自动迁移与数据仓储统一出口
//!
//! 实现流程：
//! 1. 通过 `PgPoolOptions` 初始化全局共享 5 连接池并启动执行 `migrations/`；
//! 2. 所有 SQL 查询集中放在 `profile`、`products`、`posts` 子模块中，统一采用
//!    `sqlx::query_as` 运行时查询，避免编译期强绑定在线数据库。

pub mod docs;
pub mod posts;
pub mod products;
pub mod profile;

use std::time::Duration;

use sqlx::{PgPool, postgres::PgPoolOptions};

/// 初始化 Supabase PostgreSQL 连接池并自动执行迁移脚本
pub async fn init_pool_and_migrate(database_url: &str) -> Result<PgPool, String> {
    let pool = PgPoolOptions::new()
        .max_connections(5)
        .acquire_timeout(Duration::from_secs(10))
        .connect(database_url)
        .await
        .map_err(|e| format!("连接 PostgreSQL 失败: {e}"))?;

    sqlx::migrate!("./migrations")
        .run(&pool)
        .await
        .map_err(|e| format!("执行数据库迁移失败: {e}"))?;

    Ok(pool)
}

/// 轻量数据库连通性探测（用于 `/healthz?db=1` 与防免费层休眠）
pub async fn ping(pool: &PgPool) -> Result<(), sqlx::Error> {
    sqlx::query_scalar::<_, i32>("SELECT 1")
        .fetch_one(pool)
        .await
        .map(|_| ())
}
