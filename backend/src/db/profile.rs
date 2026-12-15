//! 站点与个人资料数据仓储 (`site_profile`)
//!
//! 实现流程：
//! 读写全局固定单行配置 `id = 1`，不存在时自动兜底写入默认行。

use sqlx::{PgPool, types::Json};

use crate::{
    error::AppResult,
    models::{SiteProfile, UpdateProfileRequest},
};

/// 获取站点个人资料配置
pub async fn get_profile(pool: &PgPool) -> AppResult<SiteProfile> {
    let profile = sqlx::query_as::<_, SiteProfile>(
        r#"
        SELECT id, display_name, headline, bio_md, avatar_url, status_text,
               social_links, payment_methods, home_config, updated_at
        FROM site_profile
        WHERE id = 1
        "#,
    )
    .fetch_one(pool)
    .await?;

    Ok(profile)
}

/// 更新站点个人资料、可选收款渠道与首页展示配置并返回最新值
pub async fn update_profile(pool: &PgPool, req: &UpdateProfileRequest) -> AppResult<SiteProfile> {
    let profile = sqlx::query_as::<_, SiteProfile>(
        r#"
        UPDATE site_profile
        SET display_name    = $1,
            headline        = $2,
            bio_md          = $3,
            avatar_url      = $4,
            status_text     = $5,
            social_links    = $6,
            payment_methods = COALESCE($7, payment_methods),
            home_config     = COALESCE($8, home_config),
            updated_at      = now()
        WHERE id = 1
        RETURNING id, display_name, headline, bio_md, avatar_url, status_text,
                  social_links, payment_methods, home_config, updated_at
        "#,
    )
    .bind(req.display_name.trim())
    .bind(req.headline.trim())
    .bind(&req.bio_md)
    .bind(req.avatar_url.trim())
    .bind(req.status_text.trim())
    .bind(Json(&req.social_links))
    .bind(req.payment_methods.as_ref().map(Json))
    .bind(req.home_config.as_ref().map(Json))
    .fetch_one(pool)
    .await?;

    Ok(profile)
}
