//! 前后端交互 DTO、数据库行模型与纯逻辑辅助函数
//!
//! 实现流程：
//! 1. 定义 `SiteProfile`、`Product`、`Release`、`Post` 四大核心模型（派生 `sqlx::FromRow` 与 `Serialize`）；
//! 2. 定义后台新增/更新请求载荷与统一校验方法；
//! 3. 提供随笔自动 `slug` 生成器与状态白名单校验，并在本模块内附单元测试。

use chrono::{DateTime, NaiveDate, Utc};
use serde::{Deserialize, Serialize};
use sqlx::{FromRow, types::Json};
use uuid::Uuid;

use crate::error::{AppError, AppResult};

/// 社交/外链项
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct SocialLink {
    pub label: String,
    pub url: String,
}

/// 站点个人资料行模型 (`site_profile`)
#[derive(Debug, Clone, Serialize, FromRow)]
pub struct SiteProfile {
    pub id: i16,
    pub display_name: String,
    pub headline: String,
    pub bio_md: String,
    pub avatar_url: String,
    pub status_text: String,
    pub social_links: Json<Vec<SocialLink>>,
    pub updated_at: DateTime<Utc>,
}

/// 更新个人资料请求
#[derive(Debug, Deserialize)]
pub struct UpdateProfileRequest {
    pub display_name: String,
    pub headline: String,
    pub bio_md: String,
    #[serde(default)]
    pub avatar_url: String,
    #[serde(default)]
    pub status_text: String,
    #[serde(default)]
    pub social_links: Vec<SocialLink>,
}

/// 自研产品行模型 (`products`)
#[derive(Debug, Clone, Serialize, FromRow)]
pub struct Product {
    pub id: Uuid,
    pub slug: String,
    pub name: String,
    pub summary: String,
    pub description_md: String,
    pub status: String,
    pub platforms: Vec<String>,
    pub github_repo: String,
    pub download_url: String,
    pub cover_url: String,
    pub model_url: String,
    pub latest_version: String,
    pub sort_order: i32,
    pub is_published: bool,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

/// 后台产品列表项（带版本数量）
#[derive(Debug, Clone, Serialize, FromRow)]
pub struct AdminProductItem {
    pub id: Uuid,
    pub slug: String,
    pub name: String,
    pub summary: String,
    pub description_md: String,
    pub status: String,
    pub platforms: Vec<String>,
    pub github_repo: String,
    pub download_url: String,
    pub cover_url: String,
    pub model_url: String,
    pub latest_version: String,
    pub sort_order: i32,
    pub is_published: bool,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
    pub release_count: i64,
}

/// 版本更新日志行模型 (`releases`)
#[derive(Debug, Clone, Serialize, FromRow)]
pub struct Release {
    pub id: Uuid,
    pub product_id: Uuid,
    pub version: String,
    pub release_date: NaiveDate,
    pub changelog_md: String,
    pub release_url: String,
    pub created_at: DateTime<Utc>,
}

/// 产品详情聚合响应（产品本体 + 倒序版本列表）
#[derive(Debug, Clone, Serialize)]
pub struct ProductDetail {
    #[serde(flatten)]
    pub product: Product,
    pub releases: Vec<Release>,
}

/// 新增 / 更新产品请求
#[derive(Debug, Deserialize)]
pub struct UpsertProductRequest {
    pub slug: String,
    pub name: String,
    #[serde(default)]
    pub summary: String,
    #[serde(default)]
    pub description_md: String,
    #[serde(default = "default_product_status")]
    pub status: String,
    #[serde(default)]
    pub platforms: Vec<String>,
    #[serde(default)]
    pub github_repo: String,
    #[serde(default)]
    pub download_url: String,
    #[serde(default)]
    pub cover_url: String,
    #[serde(default)]
    pub model_url: String,
    #[serde(default)]
    pub latest_version: String,
    #[serde(default = "default_sort_order")]
    pub sort_order: i32,
    #[serde(default)]
    pub is_published: bool,
}

fn default_product_status() -> String {
    "wip".to_string()
}

fn default_sort_order() -> i32 {
    100
}

/// 新增 / 更新版本记录请求
#[derive(Debug, Deserialize)]
pub struct UpsertReleaseRequest {
    pub version: String,
    pub release_date: Option<NaiveDate>,
    #[serde(default)]
    pub changelog_md: String,
    #[serde(default)]
    pub release_url: String,
}

/// GitHub Releases 同步结果
#[derive(Debug, Serialize)]
pub struct SyncGithubResult {
    pub synced_count: usize,
    pub latest_version: Option<String>,
    pub download_url: Option<String>,
}

/// 文章与动态随笔行模型 (`posts`)
#[derive(Debug, Clone, Serialize, FromRow)]
pub struct Post {
    pub id: Uuid,
    pub slug: String,
    pub title: String,
    pub kind: String,
    pub summary: String,
    pub content_md: String,
    pub tags: Vec<String>,
    pub is_published: bool,
    pub is_pinned: bool,
    pub published_at: Option<DateTime<Utc>>,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

/// 新增 / 更新文章或随笔请求
#[derive(Debug, Deserialize)]
pub struct UpsertPostRequest {
    #[serde(default)]
    pub slug: String,
    pub title: String,
    pub kind: String,
    #[serde(default)]
    pub summary: String,
    #[serde(default)]
    pub content_md: String,
    #[serde(default)]
    pub tags: Vec<String>,
    #[serde(default)]
    pub is_published: bool,
    #[serde(default)]
    pub is_pinned: bool,
}

/// 文件上传响应
#[derive(Debug, Serialize)]
pub struct UploadResult {
    pub url: String,
    pub path: String,
    pub content_type: String,
    pub size_bytes: usize,
}

/// 校验产品发布状态枚举
pub fn validate_product_status(status: &str) -> AppResult<()> {
    match status {
        "published" | "beta" | "wip" => Ok(()),
        _ => Err(AppError::BadRequest(
            "status 仅允许 published、beta 或 wip".to_string(),
        )),
    }
}

/// 校验内容类型枚举
pub fn validate_post_kind(kind: &str) -> AppResult<()> {
    match kind {
        "article" | "note" => Ok(()),
        _ => Err(AppError::BadRequest(
            "kind 仅允许 article 或 note".to_string(),
        )),
    }
}

/// 当随笔未手填 slug 时，自动生成 `note-YYYYMMDD-xxxxxx`
pub fn generate_note_slug() -> String {
    let date = Utc::now().format("%Y%m%d");
    let suffix = &Uuid::new_v4().simple().to_string()[..6];
    format!("note-{date}-{suffix}")
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::validation::validate_slug;

    #[test]
    fn product_status_and_post_kind_validation() {
        assert!(validate_product_status("published").is_ok());
        assert!(validate_product_status("beta").is_ok());
        assert!(validate_product_status("wip").is_ok());
        assert!(validate_product_status("archived").is_err());

        assert!(validate_post_kind("article").is_ok());
        assert!(validate_post_kind("note").is_ok());
        assert!(validate_post_kind("video").is_err());
    }

    #[test]
    fn generated_note_slug_is_always_valid_and_unique() {
        let s1 = generate_note_slug();
        let s2 = generate_note_slug();
        assert!(s1.starts_with("note-"));
        assert_ne!(s1, s2);
        assert!(validate_slug(&s1).is_ok());
    }
}
