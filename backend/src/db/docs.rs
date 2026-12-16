//! 产品独立官网文档数据仓储 (`product_docs`)
//!
//! 实现流程：
//! 1. 公开查询只返回已公开产品下 `is_published = true` 的文档，并按 `sort_order ASC, created_at ASC` 排序；
//! 2. 列表接口返回不含大体积 `content_md` 的 `ProductDocSummary`，保证侧边栏导航渲染轻量；
//! 3. 后台接口支持查询含草稿的全部文档及增删改，遇到 `(product_id, slug)` 唯一冲突返回友好 409 错误。

use sqlx::PgPool;
use uuid::Uuid;

use crate::{
    error::{AppError, AppResult},
    models::{ProductDoc, ProductDocSummary, UpsertProductDocRequest},
};

/// 查询指定已公开产品下所有已发布文档摘要列表
pub async fn list_public_docs_by_product_slug(
    pool: &PgPool,
    product_slug: &str,
) -> AppResult<Vec<ProductDocSummary>> {
    let exists = sqlx::query_scalar::<_, bool>(
        "SELECT EXISTS(SELECT 1 FROM products WHERE slug = $1 AND is_published = true)",
    )
    .bind(product_slug)
    .fetch_one(pool)
    .await?;

    if !exists {
        return Err(AppError::NotFound(format!(
            "未找到已公开的产品: {product_slug}"
        )));
    }

    let rows = sqlx::query_as::<_, ProductDocSummary>(
        r#"
        SELECT d.id, d.product_id, d.slug, d.category, d.title, d.summary, d.sort_order, d.updated_at
        FROM product_docs d
        INNER JOIN products p ON p.id = d.product_id
        WHERE p.slug = $1
          AND p.is_published = true
          AND d.is_published = true
        ORDER BY d.sort_order ASC, d.created_at ASC
        "#,
    )
    .bind(product_slug)
    .fetch_all(pool)
    .await?;

    Ok(rows)
}

/// 按产品 slug 与文档 slug 查询单篇已发布文档详情
pub async fn get_public_doc_by_slug(
    pool: &PgPool,
    product_slug: &str,
    doc_slug: &str,
) -> AppResult<ProductDoc> {
    sqlx::query_as::<_, ProductDoc>(
        r#"
        SELECT d.id, d.product_id, d.slug, d.category, d.title, d.summary,
               d.content_md, d.sort_order, d.is_published, d.created_at, d.updated_at
        FROM product_docs d
        INNER JOIN products p ON p.id = d.product_id
        WHERE p.slug = $1
          AND p.is_published = true
          AND d.slug = $2
          AND d.is_published = true
        "#,
    )
    .bind(product_slug)
    .bind(doc_slug)
    .fetch_optional(pool)
    .await?
    .ok_or_else(|| AppError::NotFound(format!("未找到已发布的文档: {product_slug}/{doc_slug}")))
}

/// 后台查询指定产品的全部文档（含草稿）
pub async fn list_admin_docs(pool: &PgPool, product_id: Uuid) -> AppResult<Vec<ProductDoc>> {
    let rows = sqlx::query_as::<_, ProductDoc>(
        r#"
        SELECT id, product_id, slug, category, title, summary,
               content_md, sort_order, is_published, created_at, updated_at
        FROM product_docs
        WHERE product_id = $1
        ORDER BY sort_order ASC, created_at ASC
        "#,
    )
    .bind(product_id)
    .fetch_all(pool)
    .await?;

    Ok(rows)
}

/// 后台新增文档
pub async fn create_doc(
    pool: &PgPool,
    product_id: Uuid,
    req: &UpsertProductDocRequest,
) -> AppResult<ProductDoc> {
    let category = normalized_category(&req.category);
    let res = sqlx::query_as::<_, ProductDoc>(
        r#"
        INSERT INTO product_docs (
            product_id, slug, category, title, summary, content_md, sort_order, is_published
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
        RETURNING id, product_id, slug, category, title, summary,
                  content_md, sort_order, is_published, created_at, updated_at
        "#,
    )
    .bind(product_id)
    .bind(req.slug.trim())
    .bind(category)
    .bind(req.title.trim())
    .bind(req.summary.trim())
    .bind(&req.content_md)
    .bind(req.sort_order)
    .bind(req.is_published)
    .fetch_one(pool)
    .await;

    map_unique_conflict(res, "该产品下已存在相同的文档 slug")
}

/// 后台更新文档
pub async fn update_doc(
    pool: &PgPool,
    product_id: Uuid,
    doc_id: Uuid,
    req: &UpsertProductDocRequest,
) -> AppResult<ProductDoc> {
    let category = normalized_category(&req.category);
    let res = sqlx::query_as::<_, ProductDoc>(
        r#"
        UPDATE product_docs
        SET slug = $3,
            category = $4,
            title = $5,
            summary = $6,
            content_md = $7,
            sort_order = $8,
            is_published = $9,
            updated_at = now()
        WHERE product_id = $1 AND id = $2
        RETURNING id, product_id, slug, category, title, summary,
                  content_md, sort_order, is_published, created_at, updated_at
        "#,
    )
    .bind(product_id)
    .bind(doc_id)
    .bind(req.slug.trim())
    .bind(category)
    .bind(req.title.trim())
    .bind(req.summary.trim())
    .bind(&req.content_md)
    .bind(req.sort_order)
    .bind(req.is_published)
    .fetch_optional(pool)
    .await;

    match map_unique_conflict(res, "该产品下已存在相同的文档 slug")? {
        Some(doc) => Ok(doc),
        None => Err(AppError::NotFound("文档不存在".to_string())),
    }
}

/// 后台删除文档
pub async fn delete_doc(pool: &PgPool, product_id: Uuid, doc_id: Uuid) -> AppResult<()> {
    let affected = sqlx::query("DELETE FROM product_docs WHERE product_id = $1 AND id = $2")
        .bind(product_id)
        .bind(doc_id)
        .execute(pool)
        .await?
        .rows_affected();

    if affected == 0 {
        return Err(AppError::NotFound("文档不存在".to_string()));
    }
    Ok(())
}

fn normalized_category(raw: &str) -> &str {
    let trimmed = raw.trim();
    if trimmed.is_empty() {
        "使用说明"
    } else {
        trimmed
    }
}

fn map_unique_conflict<T>(res: Result<T, sqlx::Error>, msg: &str) -> AppResult<T> {
    res.map_err(|err| {
        if let sqlx::Error::Database(ref db_err) = err
            && db_err.code().as_deref() == Some("23505")
        {
            return AppError::Conflict(msg.to_string());
        }
        AppError::Database(err)
    })
}
