//! 文章与动态随笔数据仓储 (`posts`)
//!
//! 实现流程：
//! 1. 公开查询仅返回 `is_published = true`，支持按 `kind`（`article` / `note`）、`tag`
//!    与分页参数筛选，置顶优先、按发布时间倒序；
//! 2. 首次切换为已发布时自动写入 `published_at = now()`，草稿保持原值不覆盖。

use sqlx::PgPool;
use uuid::Uuid;

use crate::{
    error::{AppError, AppResult},
    models::{Post, UpsertPostRequest},
};

/// 公开查询已发布文章/随笔列表
pub async fn list_public_posts(
    pool: &PgPool,
    kind: Option<&str>,
    tag: Option<&str>,
    limit: i64,
    offset: i64,
) -> AppResult<Vec<Post>> {
    let rows = sqlx::query_as::<_, Post>(
        r#"
        SELECT id, slug, title, kind, summary, content_md, tags,
               is_published, is_pinned, published_at, created_at, updated_at
        FROM posts
        WHERE is_published = true
          AND ($1::text IS NULL OR kind = $1)
          AND ($2::text IS NULL OR $2 = ANY(tags))
        ORDER BY is_pinned DESC, published_at DESC NULLS LAST, created_at DESC
        LIMIT $3 OFFSET $4
        "#,
    )
    .bind(kind)
    .bind(tag)
    .bind(limit.clamp(1, 100))
    .bind(offset.max(0))
    .fetch_all(pool)
    .await?;

    Ok(rows)
}

/// 公开查询单篇已发布文章/随笔详情
pub async fn get_public_post_by_slug(pool: &PgPool, slug: &str) -> AppResult<Post> {
    sqlx::query_as::<_, Post>(
        r#"
        SELECT id, slug, title, kind, summary, content_md, tags,
               is_published, is_pinned, published_at, created_at, updated_at
        FROM posts
        WHERE slug = $1 AND is_published = true
        "#,
    )
    .bind(slug)
    .fetch_optional(pool)
    .await?
    .ok_or_else(|| AppError::NotFound(format!("未找到已发布的内容: {slug}")))
}

/// 后台查询全部文章与随笔（含草稿）
pub async fn list_admin_posts(pool: &PgPool, kind: Option<&str>) -> AppResult<Vec<Post>> {
    let rows = sqlx::query_as::<_, Post>(
        r#"
        SELECT id, slug, title, kind, summary, content_md, tags,
               is_published, is_pinned, published_at, created_at, updated_at
        FROM posts
        WHERE ($1::text IS NULL OR kind = $1)
        ORDER BY is_pinned DESC, updated_at DESC
        "#,
    )
    .bind(kind)
    .fetch_all(pool)
    .await?;

    Ok(rows)
}

/// 新增文章或随笔
pub async fn create_post(pool: &PgPool, slug: &str, req: &UpsertPostRequest) -> AppResult<Post> {
    let res = sqlx::query_as::<_, Post>(
        r#"
        INSERT INTO posts (
            slug, title, kind, summary, content_md, tags,
            is_published, is_pinned, published_at
        )
        VALUES (
            $1, $2, $3, $4, $5, $6, $7, $8,
            CASE WHEN $7 THEN now() ELSE NULL END
        )
        RETURNING id, slug, title, kind, summary, content_md, tags,
                  is_published, is_pinned, published_at, created_at, updated_at
        "#,
    )
    .bind(slug)
    .bind(req.title.trim())
    .bind(req.kind.trim())
    .bind(req.summary.trim())
    .bind(&req.content_md)
    .bind(&req.tags)
    .bind(req.is_published)
    .bind(req.is_pinned)
    .fetch_one(pool)
    .await;

    map_unique_conflict(res, "该文章/随笔 slug 已被占用")
}

/// 更新文章或随笔
pub async fn update_post(
    pool: &PgPool,
    id: Uuid,
    slug: &str,
    req: &UpsertPostRequest,
) -> AppResult<Post> {
    let res = sqlx::query_as::<_, Post>(
        r#"
        UPDATE posts
        SET slug = $2,
            title = $3,
            kind = $4,
            summary = $5,
            content_md = $6,
            tags = $7,
            is_published = $8,
            is_pinned = $9,
            published_at = CASE
                WHEN $8 AND published_at IS NULL THEN now()
                ELSE published_at
            END,
            updated_at = now()
        WHERE id = $1
        RETURNING id, slug, title, kind, summary, content_md, tags,
                  is_published, is_pinned, published_at, created_at, updated_at
        "#,
    )
    .bind(id)
    .bind(slug)
    .bind(req.title.trim())
    .bind(req.kind.trim())
    .bind(req.summary.trim())
    .bind(&req.content_md)
    .bind(&req.tags)
    .bind(req.is_published)
    .bind(req.is_pinned)
    .fetch_optional(pool)
    .await;

    match map_unique_conflict(res, "该文章/随笔 slug 已被占用")? {
        Some(post) => Ok(post),
        None => Err(AppError::NotFound("文章或随笔不存在".to_string())),
    }
}

/// 删除文章或随笔
pub async fn delete_post(pool: &PgPool, id: Uuid) -> AppResult<()> {
    let affected = sqlx::query("DELETE FROM posts WHERE id = $1")
        .bind(id)
        .execute(pool)
        .await?
        .rows_affected();

    if affected == 0 {
        return Err(AppError::NotFound("文章或随笔不存在".to_string()));
    }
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
