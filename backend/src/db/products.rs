//! 产品与版本更新日志数据仓储 (`products` / `releases`)
//!
//! 实现流程：
//! 1. 公开查询严格过滤 `is_published = true` 并按 `sort_order ASC` 排序；
//! 2. 后台查询返回全部产品（含草稿）及关联版本计数；
//! 3. 版本写入提供 `ON CONFLICT (product_id, version) DO UPDATE` 幂等同步方法，
//!    供一键拉取 GitHub Releases 反复执行而不产生重复记录。

use chrono::NaiveDate;
use sqlx::{PgPool, types::Json};
use uuid::Uuid;

use crate::{
    error::{AppError, AppResult},
    models::{
        AdminProductItem, PricingPlan, Product, ProductDetail, ProductPricingConfig,
        ProductSiteConfig, Release, UpdateProductPricingRequest, UpsertProductRequest,
        UpsertReleaseRequest,
    },
};

/// 查询全部已公开产品列表
pub async fn list_public_products(pool: &PgPool) -> AppResult<Vec<Product>> {
    let rows = sqlx::query_as::<_, Product>(
        r#"
        SELECT id, slug, name, summary, description_md, status, platforms,
               github_repo, download_url, cover_url, model_url, latest_version,
               pricing_enabled, pricing_note, privacy_policy_md, privacy_policy_updated_at,
               ms_store_url, site_enabled, site_config, sort_order, is_published, created_at, updated_at
        FROM products
        WHERE is_published = true
        ORDER BY sort_order ASC, created_at DESC
        "#,
    )
    .fetch_all(pool)
    .await?;

    Ok(rows)
}

/// 按 slug 查询单个已公开产品、倒序版本日志及启用中的定价方案
pub async fn get_public_product_by_slug(pool: &PgPool, slug: &str) -> AppResult<ProductDetail> {
    let product = sqlx::query_as::<_, Product>(
        r#"
        SELECT id, slug, name, summary, description_md, status, platforms,
               github_repo, download_url, cover_url, model_url, latest_version,
               pricing_enabled, pricing_note, privacy_policy_md, privacy_policy_updated_at,
               ms_store_url, site_enabled, site_config, sort_order, is_published, created_at, updated_at
        FROM products
        WHERE slug = $1 AND is_published = true
        "#,
    )
    .bind(slug)
    .fetch_optional(pool)
    .await?
    .ok_or_else(|| AppError::NotFound(format!("未找到已公开的产品: {slug}")))?;

    let releases = list_releases(pool, product.id).await?;
    let pricing_plans = if product.pricing_enabled {
        list_public_pricing_plans(pool, product.id).await?
    } else {
        Vec::new()
    };

    Ok(ProductDetail {
        product,
        releases,
        pricing_plans,
    })
}

/// 后台查询全部产品（含未公开）及各自版本数、启用定价档位数与文档篇数
pub async fn list_admin_products(pool: &PgPool) -> AppResult<Vec<AdminProductItem>> {
    let rows = sqlx::query_as::<_, AdminProductItem>(
        r#"
        SELECT p.id, p.slug, p.name, p.summary, p.description_md, p.status, p.platforms,
               p.github_repo, p.download_url, p.cover_url, p.model_url, p.latest_version,
               p.pricing_enabled, p.pricing_note, p.privacy_policy_md, p.privacy_policy_updated_at,
               p.ms_store_url, p.site_enabled, p.site_config, p.sort_order, p.is_published, p.created_at, p.updated_at,
               (SELECT COUNT(*) FROM releases r WHERE r.product_id = p.id) AS release_count,
               (SELECT COUNT(*) FROM product_pricing_plans pp WHERE pp.product_id = p.id AND pp.is_enabled = true) AS pricing_plan_count,
               (SELECT COUNT(*) FROM product_docs pd WHERE pd.product_id = p.id) AS doc_count
        FROM products p
        ORDER BY p.sort_order ASC, p.created_at DESC
        "#,
    )
    .fetch_all(pool)
    .await?;

    Ok(rows)
}

/// 按 UUID 获取产品（含未公开，后台编辑与同步用）
pub async fn get_product_by_id(pool: &PgPool, id: Uuid) -> AppResult<Product> {
    sqlx::query_as::<_, Product>(
        r#"
        SELECT id, slug, name, summary, description_md, status, platforms,
               github_repo, download_url, cover_url, model_url, latest_version,
               pricing_enabled, pricing_note, privacy_policy_md, privacy_policy_updated_at,
               ms_store_url, site_enabled, site_config, sort_order, is_published, created_at, updated_at
        FROM products
        WHERE id = $1
        "#,
    )
    .bind(id)
    .fetch_optional(pool)
    .await?
    .ok_or_else(|| AppError::NotFound("产品不存在".to_string()))
}

/// 新增产品
pub async fn create_product(pool: &PgPool, req: &UpsertProductRequest) -> AppResult<Product> {
    let site_config = req.site_config.clone().unwrap_or_default();
    let res = sqlx::query_as::<_, Product>(
        r#"
        INSERT INTO products (
            slug, name, summary, description_md, status, platforms,
            github_repo, download_url, cover_url, model_url,
            latest_version, pricing_enabled, pricing_note,
            privacy_policy_md, privacy_policy_updated_at,
            ms_store_url, site_enabled, site_config, sort_order, is_published
        )
        VALUES (
            $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13,
            $14, CASE WHEN btrim($14) = '' THEN NULL ELSE now() END,
            $15, $16, $17, $18, $19
        )
        RETURNING id, slug, name, summary, description_md, status, platforms,
                  github_repo, download_url, cover_url, model_url, latest_version,
                  pricing_enabled, pricing_note, privacy_policy_md, privacy_policy_updated_at,
                  ms_store_url, site_enabled, site_config, sort_order, is_published, created_at, updated_at
        "#,
    )
    .bind(req.slug.trim())
    .bind(req.name.trim())
    .bind(req.summary.trim())
    .bind(&req.description_md)
    .bind(req.status.trim())
    .bind(&req.platforms)
    .bind(req.github_repo.trim())
    .bind(req.download_url.trim())
    .bind(req.cover_url.trim())
    .bind(req.model_url.trim())
    .bind(req.latest_version.trim())
    .bind(req.pricing_enabled)
    .bind(req.pricing_note.trim())
    .bind(&req.privacy_policy_md)
    .bind(req.ms_store_url.trim())
    .bind(req.site_enabled)
    .bind(Json::<ProductSiteConfig>(site_config))
    .bind(req.sort_order)
    .bind(req.is_published)
    .fetch_one(pool)
    .await;

    map_unique_conflict(res, "该产品 slug 已被占用")
}

/// 更新产品
pub async fn update_product(
    pool: &PgPool,
    id: Uuid,
    req: &UpsertProductRequest,
) -> AppResult<Product> {
    let site_config_json = req.site_config.as_ref().map(Json);
    let res = sqlx::query_as::<_, Product>(
        r#"
        UPDATE products
        SET slug = $2,
            name = $3,
            summary = $4,
            description_md = $5,
            status = $6,
            platforms = $7,
            github_repo = $8,
            download_url = $9,
            cover_url = $10,
            model_url = $11,
            latest_version = $12,
            pricing_enabled = $13,
            pricing_note = $14,
            privacy_policy_md = $15,
            privacy_policy_updated_at = CASE
                WHEN btrim($15) = '' THEN NULL
                WHEN privacy_policy_md IS DISTINCT FROM $15 THEN now()
                ELSE COALESCE(privacy_policy_updated_at, now())
            END,
            ms_store_url = $16,
            site_enabled = $17,
            site_config = COALESCE($18, site_config),
            sort_order = $19,
            is_published = $20,
            updated_at = now()
        WHERE id = $1
        RETURNING id, slug, name, summary, description_md, status, platforms,
                  github_repo, download_url, cover_url, model_url, latest_version,
                  pricing_enabled, pricing_note, privacy_policy_md, privacy_policy_updated_at,
                  ms_store_url, site_enabled, site_config, sort_order, is_published, created_at, updated_at
        "#,
    )
    .bind(id)
    .bind(req.slug.trim())
    .bind(req.name.trim())
    .bind(req.summary.trim())
    .bind(&req.description_md)
    .bind(req.status.trim())
    .bind(&req.platforms)
    .bind(req.github_repo.trim())
    .bind(req.download_url.trim())
    .bind(req.cover_url.trim())
    .bind(req.model_url.trim())
    .bind(req.latest_version.trim())
    .bind(req.pricing_enabled)
    .bind(req.pricing_note.trim())
    .bind(&req.privacy_policy_md)
    .bind(req.ms_store_url.trim())
    .bind(req.site_enabled)
    .bind(site_config_json)
    .bind(req.sort_order)
    .bind(req.is_published)
    .fetch_optional(pool)
    .await;

    match map_unique_conflict(res, "该产品 slug 已被占用")? {
        Some(p) => Ok(p),
        None => Err(AppError::NotFound("产品不存在".to_string())),
    }
}

/// 删除产品（外键 ON DELETE CASCADE 自动清理关联版本）
pub async fn delete_product(pool: &PgPool, id: Uuid) -> AppResult<()> {
    let affected = sqlx::query("DELETE FROM products WHERE id = $1")
        .bind(id)
        .execute(pool)
        .await?
        .rows_affected();

    if affected == 0 {
        return Err(AppError::NotFound("产品不存在".to_string()));
    }
    Ok(())
}

/// 查询指定产品的全部版本更新日志（按日期倒序）
pub async fn list_releases(pool: &PgPool, product_id: Uuid) -> AppResult<Vec<Release>> {
    let rows = sqlx::query_as::<_, Release>(
        r#"
        SELECT id, product_id, version, release_date, changelog_md, release_url, created_at
        FROM releases
        WHERE product_id = $1
        ORDER BY release_date DESC, created_at DESC
        "#,
    )
    .bind(product_id)
    .fetch_all(pool)
    .await?;

    Ok(rows)
}

/// 手动新增版本记录
pub async fn create_release(
    pool: &PgPool,
    product_id: Uuid,
    req: &UpsertReleaseRequest,
) -> AppResult<Release> {
    let release_date = req
        .release_date
        .unwrap_or_else(|| chrono::Utc::now().date_naive());

    let res = sqlx::query_as::<_, Release>(
        r#"
        INSERT INTO releases (product_id, version, release_date, changelog_md, release_url)
        VALUES ($1, $2, $3, $4, $5)
        RETURNING id, product_id, version, release_date, changelog_md, release_url, created_at
        "#,
    )
    .bind(product_id)
    .bind(req.version.trim())
    .bind(release_date)
    .bind(&req.changelog_md)
    .bind(req.release_url.trim())
    .fetch_one(pool)
    .await;

    map_unique_conflict(res, "该产品下已存在相同版本号")
}

/// 更新指定版本记录
pub async fn update_release(
    pool: &PgPool,
    product_id: Uuid,
    release_id: Uuid,
    req: &UpsertReleaseRequest,
) -> AppResult<Release> {
    let release_date = req
        .release_date
        .unwrap_or_else(|| chrono::Utc::now().date_naive());

    let res = sqlx::query_as::<_, Release>(
        r#"
        UPDATE releases
        SET version = $3,
            release_date = $4,
            changelog_md = $5,
            release_url = $6
        WHERE id = $2 AND product_id = $1
        RETURNING id, product_id, version, release_date, changelog_md, release_url, created_at
        "#,
    )
    .bind(product_id)
    .bind(release_id)
    .bind(req.version.trim())
    .bind(release_date)
    .bind(&req.changelog_md)
    .bind(req.release_url.trim())
    .fetch_optional(pool)
    .await;

    match map_unique_conflict(res, "该产品下已存在相同版本号")? {
        Some(r) => Ok(r),
        None => Err(AppError::NotFound("版本记录不存在".to_string())),
    }
}

/// 删除版本记录
pub async fn delete_release(pool: &PgPool, product_id: Uuid, release_id: Uuid) -> AppResult<()> {
    let affected = sqlx::query("DELETE FROM releases WHERE id = $2 AND product_id = $1")
        .bind(product_id)
        .bind(release_id)
        .execute(pool)
        .await?
        .rows_affected();

    if affected == 0 {
        return Err(AppError::NotFound("版本记录不存在".to_string()));
    }
    Ok(())
}

/// GitHub Releases 幂等写入（存在同版本号则更新日期、日志与链接）
pub async fn upsert_release_from_github(
    pool: &PgPool,
    product_id: Uuid,
    version: &str,
    release_date: NaiveDate,
    changelog_md: &str,
    release_url: &str,
) -> AppResult<()> {
    sqlx::query(
        r#"
        INSERT INTO releases (product_id, version, release_date, changelog_md, release_url)
        VALUES ($1, $2, $3, $4, $5)
        ON CONFLICT (product_id, version)
        DO UPDATE SET
            release_date = EXCLUDED.release_date,
            changelog_md = EXCLUDED.changelog_md,
            release_url  = EXCLUDED.release_url
        "#,
    )
    .bind(product_id)
    .bind(version)
    .bind(release_date)
    .bind(changelog_md)
    .bind(release_url)
    .execute(pool)
    .await?;

    Ok(())
}

/// 同步完成后回写产品最新版本号与下载直链
pub async fn update_product_latest_release(
    pool: &PgPool,
    product_id: Uuid,
    latest_version: &str,
    download_url: &str,
) -> AppResult<()> {
    sqlx::query(
        r#"
        UPDATE products
        SET latest_version = $2,
            download_url   = $3,
            updated_at     = now()
        WHERE id = $1
        "#,
    )
    .bind(product_id)
    .bind(latest_version)
    .bind(download_url)
    .execute(pool)
    .await?;

    Ok(())
}

/// 查询指定产品的前台启用定价方案（按 sort_order 升序）
pub async fn list_public_pricing_plans(
    pool: &PgPool,
    product_id: Uuid,
) -> AppResult<Vec<PricingPlan>> {
    let rows = sqlx::query_as::<_, PricingPlan>(
        r#"
        SELECT id, product_id, tier_key, name, price_cents, original_price_cents,
               currency, billing_label, tagline, features, is_recommended, is_enabled,
               checkout_urls, sort_order, created_at, updated_at
        FROM product_pricing_plans
        WHERE product_id = $1 AND is_enabled = true
        ORDER BY sort_order ASC, created_at ASC
        "#,
    )
    .bind(product_id)
    .fetch_all(pool)
    .await?;

    Ok(rows)
}

/// 查询指定产品的全部定价方案（含未启用档位，供后台编辑）
pub async fn list_all_pricing_plans(
    pool: &PgPool,
    product_id: Uuid,
) -> AppResult<Vec<PricingPlan>> {
    let rows = sqlx::query_as::<_, PricingPlan>(
        r#"
        SELECT id, product_id, tier_key, name, price_cents, original_price_cents,
               currency, billing_label, tagline, features, is_recommended, is_enabled,
               checkout_urls, sort_order, created_at, updated_at
        FROM product_pricing_plans
        WHERE product_id = $1
        ORDER BY sort_order ASC, created_at ASC
        "#,
    )
    .bind(product_id)
    .fetch_all(pool)
    .await?;

    Ok(rows)
}

/// 后台读取单产品定价总开关、说明与全部档位
pub async fn get_product_pricing(
    pool: &PgPool,
    product_id: Uuid,
) -> AppResult<ProductPricingConfig> {
    let product = get_product_by_id(pool, product_id).await?;
    let plans = list_all_pricing_plans(pool, product_id).await?;
    Ok(ProductPricingConfig {
        product_id,
        pricing_enabled: product.pricing_enabled,
        pricing_note: product.pricing_note,
        plans,
    })
}

/// 在事务中原子更新单产品的定价总开关、说明与 4 档定价方案
pub async fn replace_product_pricing(
    pool: &PgPool,
    product_id: Uuid,
    req: &UpdateProductPricingRequest,
) -> AppResult<ProductPricingConfig> {
    let mut tx = pool.begin().await?;

    let affected = sqlx::query(
        r#"
        UPDATE products
        SET pricing_enabled = $2,
            pricing_note    = $3,
            updated_at      = now()
        WHERE id = $1
        "#,
    )
    .bind(product_id)
    .bind(req.pricing_enabled)
    .bind(req.pricing_note.trim())
    .execute(&mut *tx)
    .await?
    .rows_affected();

    if affected == 0 {
        return Err(AppError::NotFound("产品不存在".to_string()));
    }

    let kept_keys: Vec<String> = req
        .plans
        .iter()
        .map(|p| p.tier_key.trim().to_string())
        .collect();

    if kept_keys.is_empty() {
        sqlx::query("DELETE FROM product_pricing_plans WHERE product_id = $1")
            .bind(product_id)
            .execute(&mut *tx)
            .await?;
    } else {
        sqlx::query(
            "DELETE FROM product_pricing_plans WHERE product_id = $1 AND NOT (tier_key = ANY($2))",
        )
        .bind(product_id)
        .bind(&kept_keys)
        .execute(&mut *tx)
        .await?;
    }

    for plan in &req.plans {
        let features: Vec<String> = plan
            .features
            .iter()
            .map(|f| f.trim().to_string())
            .filter(|f| !f.is_empty())
            .collect();
        let currency = if plan.currency.trim().is_empty() {
            "CNY"
        } else {
            plan.currency.trim()
        };

        sqlx::query(
            r#"
            INSERT INTO product_pricing_plans (
                product_id, tier_key, name, price_cents, original_price_cents,
                currency, billing_label, tagline, features, is_recommended,
                is_enabled, checkout_urls, sort_order
            )
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
            ON CONFLICT (product_id, tier_key)
            DO UPDATE SET
                name                 = EXCLUDED.name,
                price_cents          = EXCLUDED.price_cents,
                original_price_cents = EXCLUDED.original_price_cents,
                currency             = EXCLUDED.currency,
                billing_label        = EXCLUDED.billing_label,
                tagline              = EXCLUDED.tagline,
                features             = EXCLUDED.features,
                is_recommended       = EXCLUDED.is_recommended,
                is_enabled           = EXCLUDED.is_enabled,
                checkout_urls        = EXCLUDED.checkout_urls,
                sort_order           = EXCLUDED.sort_order,
                updated_at           = now()
            "#,
        )
        .bind(product_id)
        .bind(plan.tier_key.trim())
        .bind(plan.name.trim())
        .bind(plan.price_cents)
        .bind(plan.original_price_cents)
        .bind(currency)
        .bind(plan.billing_label.trim())
        .bind(plan.tagline.trim())
        .bind(&features)
        .bind(plan.is_recommended)
        .bind(plan.is_enabled)
        .bind(Json(&plan.checkout_urls))
        .bind(plan.sort_order)
        .execute(&mut *tx)
        .await?;
    }

    tx.commit().await?;

    get_product_pricing(pool, product_id).await
}

fn map_unique_conflict<T>(res: Result<T, sqlx::Error>, msg: &str) -> AppResult<T> {
    res.map_err(|err| {
        if let sqlx::Error::Database(ref db_err) = err {
            if db_err.code().as_deref() == Some("23505") {
                return AppError::Conflict(msg.to_string());
            }
        }
        AppError::Database(err)
    })
}
