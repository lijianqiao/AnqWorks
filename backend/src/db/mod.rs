//! PostgreSQL 连接池与自动迁移唯一入口
//!
//! 实现流程：
//! 1. 使用 `sqlx::postgres::PgPoolOptions` 初始化全局共享连接池（上限 5 条连接，适配
//!    Supabase 免费层 Session Pooler `:5432` 端口的 IPv4 与连接数约束）；
//! 2. 服务启动时执行 `sqlx::migrate!("./migrations").run(&pool)` 自动创建或升级表结构；
//! 3. 提供 `ping` 探活方法供 `/healthz?db=1` 使用。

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
