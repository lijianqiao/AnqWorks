//! 产品与版本更新日志数据仓储 (`products` / `releases`)
//!
//! 实现流程：
//! 1. 公开查询严格过滤 `is_published = true` 并按 `sort_order ASC` 排序；
//! 2. 后台查询返回全部产品（含草稿）及关联版本计数；
//! 3. 版本写入提供 `ON CONFLICT (product_id, version) DO UPDATE` 幂等同步方法，
//!    供一键拉取 GitHub Releases 反复执行而不产生重复记录。

use chrono::NaiveDate;
use sqlx::PgPool;
use uuid::Uuid;

use crate::{
    error::{AppError, AppResult},
    models::{
        AdminProductItem, Product, ProductDetail, Release, UpsertProductRequest,
        UpsertReleaseRequest,
    },
};

/// 查询全部已公开产品列表
pub async fn list_public_products(pool: &PgPool) -> AppResult<Vec<Product>> {
    let rows = sqlx::query_as::<_, Product>(
        r#"
        SELECT id, slug, name, summary, description_md, status, platforms,
               github_repo, download_url, cover_url, model_url, latest_version,
               sort_order, is_published, created_at, updated_at
        FROM products
        WHERE is_published = true
        ORDER BY sort_order ASC, created_at DESC
        "#,
    )
    .fetch_all(pool)
    .await?;

    Ok(rows)
}

/// 按 slug 查询单个已公开产品及其倒序版本日志
pub async fn get_public_product_by_slug(pool: &PgPool, slug: &str) -> AppResult<ProductDetail> {
    let product = sqlx::query_as::<_, Product>(
        r#"
        SELECT id, slug, name, summary, description_md, status, platforms,
               github_repo, download_url, cover_url, model_url, latest_version,
               sort_order, is_published, created_at, updated_at
        FROM products
        WHERE slug = $1 AND is_published = true
        "#,
    )
    .bind(slug)
    .fetch_optional(pool)
    .await?
    .ok_or_else(|| AppError::NotFound(format!("未找到已公开的产品: {slug}")))?;

    let releases = list_releases(pool, product.id).await?;
    Ok(ProductDetail { product, releases })
}

/// 后台查询全部产品（含未公开）及各自版本数
pub async fn list_admin_products(pool: &PgPool) -> AppResult<Vec<AdminProductItem>> {
    let rows = sqlx::query_as::<_, AdminProductItem>(
        r#"
        SELECT p.id, p.slug, p.name, p.summary, p.description_md, p.status, p.platforms,
               p.github_repo, p.download_url, p.cover_url, p.model_url, p.latest_version,
               p.sort_order, p.is_published, p.created_at, p.updated_at,
               COUNT(r.id) AS release_count
        FROM products p
        LEFT JOIN releases r ON r.product_id = p.id
        GROUP BY p.id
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
               sort_order, is_published, created_at, updated_at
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
    let res = sqlx::query_as::<_, Product>(
        r#"
        INSERT INTO products (
            slug, name, summary, description_md, status, platforms,
            github_repo, download_url, cover_url, model_url,
            latest_version, sort_order, is_published
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
        RETURNING id, slug, name, summary, description_md, status, platforms,
                  github_repo, download_url, cover_url, model_url, latest_version,
                  sort_order, is_published, created_at, updated_at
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
            sort_order = $13,
            is_published = $14,
            updated_at = now()
        WHERE id = $1
        RETURNING id, slug, name, summary, description_md, status, platforms,
                  github_repo, download_url, cover_url, model_url, latest_version,
                  sort_order, is_published, created_at, updated_at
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
