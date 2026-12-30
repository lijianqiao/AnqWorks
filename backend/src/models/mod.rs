//! 前后端交互 DTO、数据库行模型与纯逻辑辅助函数
//!
//! 实现流程：
//! 1. 定义 `SiteProfile`、`Product`、`Release`、`Post` 四大核心模型（派生 `sqlx::FromRow` 与 `Serialize`）；
//! 2. 定义后台新增/更新请求载荷与统一校验方法；
//! 3. 提供随笔自动 `slug` 生成器与状态白名单校验，并在本模块内附单元测试。

use std::collections::{BTreeMap, HashSet};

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

/// 全局收款渠道配置（如 alipay、wechat，后续可扩展 stripe / paypal 等）
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct PaymentMethodConfig {
    pub id: String,
    pub name: String,
    #[serde(default = "default_true")]
    pub enabled: bool,
    #[serde(default)]
    pub qr_url: String,
    #[serde(default)]
    pub checkout_url: String,
    #[serde(default)]
    pub instructions: String,
}

fn default_true() -> bool {
    true
}

fn default_home_products_limit() -> i32 {
    5
}

fn default_home_articles_limit() -> i32 {
    5
}

fn default_home_notes_limit() -> i32 {
    4
}

/// 首页展示策展配置（控制首页作品/Live Inspection、长文与随笔的展示数量、精选内容与顺序）
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct HomeDisplayConfig {
    #[serde(default = "default_home_products_limit")]
    pub products_limit: i32,
    #[serde(default)]
    pub featured_product_ids: Vec<Uuid>,
    #[serde(default = "default_home_articles_limit")]
    pub articles_limit: i32,
    #[serde(default)]
    pub featured_article_ids: Vec<Uuid>,
    #[serde(default = "default_home_notes_limit")]
    pub notes_limit: i32,
    #[serde(default)]
    pub featured_note_ids: Vec<Uuid>,
}

impl Default for HomeDisplayConfig {
    fn default() -> Self {
        Self {
            products_limit: default_home_products_limit(),
            featured_product_ids: Vec::new(),
            articles_limit: default_home_articles_limit(),
            featured_article_ids: Vec::new(),
            notes_limit: default_home_notes_limit(),
            featured_note_ids: Vec::new(),
        }
    }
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
    pub payment_methods: Json<Vec<PaymentMethodConfig>>,
    pub home_config: Json<HomeDisplayConfig>,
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
    #[serde(default)]
    pub payment_methods: Option<Vec<PaymentMethodConfig>>,
    #[serde(default)]
    pub home_config: Option<HomeDisplayConfig>,
}

/// 独立产品官网亮点数字项（如 `{ value: "7 天", label: "删错的聊天文件能找回" }`）
#[derive(Debug, Clone, Default, Serialize, Deserialize, PartialEq, Eq)]
pub struct ProductSiteStat {
    #[serde(default)]
    pub value: String,
    #[serde(default)]
    pub label: String,
}

/// 独立产品官网核心特性项
#[derive(Debug, Clone, Default, Serialize, Deserialize, PartialEq, Eq)]
pub struct ProductSiteFeature {
    #[serde(default)]
    pub badge: String,
    #[serde(default)]
    pub title: String,
    #[serde(default)]
    pub description: String,
    #[serde(default)]
    pub image_url: String,
}

/// 独立产品官网常见问题项
#[derive(Debug, Clone, Default, Serialize, Deserialize, PartialEq, Eq)]
pub struct ProductSiteFaq {
    #[serde(default)]
    pub question: String,
    #[serde(default)]
    pub answer: String,
}

/// 独立产品官网多图/演示视频展示项
#[derive(Debug, Clone, Default, Serialize, Deserialize, PartialEq, Eq)]
pub struct ProductSiteMediaItem {
    #[serde(default)]
    pub kind: String,
    #[serde(default)]
    pub label: String,
    #[serde(default)]
    pub url: String,
    #[serde(default)]
    pub poster_url: String,
    #[serde(default)]
    pub caption: String,
}

/// 独立产品官网「工作原理 / 使用流程」步骤项
#[derive(Debug, Clone, Default, Serialize, Deserialize, PartialEq, Eq)]
pub struct ProductSiteStep {
    #[serde(default)]
    pub title: String,
    #[serde(default)]
    pub description: String,
}

/// 独立产品官网「传统方式 vs 本产品」单行对比项
#[derive(Debug, Clone, Default, Serialize, Deserialize, PartialEq, Eq)]
pub struct ProductSiteComparisonRow {
    #[serde(default)]
    pub topic: String,
    #[serde(default)]
    pub baseline: String,
    #[serde(default)]
    pub product: String,
}

/// 独立产品官网对比区块配置
#[derive(Debug, Clone, Default, Serialize, Deserialize, PartialEq, Eq)]
pub struct ProductSiteComparison {
    #[serde(default)]
    pub title: String,
    #[serde(default)]
    pub baseline_label: String,
    #[serde(default)]
    pub product_label: String,
    #[serde(default)]
    pub rows: Vec<ProductSiteComparisonRow>,
}

/// 允许的 10 套独立官网风格白名单（留空字符串代表回退 classic 现有样式）
pub const SITE_THEME_IDS: [&str; 10] = [
    "stage", "slant", "notes", "round", "full", "slate", "cmd", "vinyl", "ink", "mesh",
];

/// 独立产品官网配置（存放在 `products.site_config` JSONB 中）
#[derive(Debug, Clone, Default, Serialize, Deserialize, PartialEq, Eq)]
pub struct ProductSiteConfig {
    #[serde(default)]
    pub theme: String,
    #[serde(default)]
    pub accent_color: String,
    #[serde(default)]
    pub logo_url: String,
    #[serde(default)]
    pub hero_badge: String,
    #[serde(default)]
    pub hero_title: String,
    #[serde(default)]
    pub hero_subtitle: String,
    #[serde(default)]
    pub hero_image_url: String,
    #[serde(default)]
    pub media_items: Vec<ProductSiteMediaItem>,
    #[serde(default)]
    pub stats: Vec<ProductSiteStat>,
    #[serde(default)]
    pub primary_cta_label: String,
    #[serde(default)]
    pub primary_cta_url: String,
    #[serde(default)]
    pub secondary_cta_label: String,
    #[serde(default)]
    pub secondary_cta_url: String,
    #[serde(default)]
    pub install_command: String,
    #[serde(default)]
    pub install_hint: String,
    #[serde(default)]
    pub cta_title: String,
    #[serde(default)]
    pub features: Vec<ProductSiteFeature>,
    #[serde(default)]
    pub workflow_steps: Vec<ProductSiteStep>,
    #[serde(default)]
    pub comparison: ProductSiteComparison,
    #[serde(default)]
    pub faqs: Vec<ProductSiteFaq>,
    #[serde(default)]
    pub feedback_url: String,
    #[serde(default)]
    pub contact_email: String,
    #[serde(default)]
    pub terms_md: String,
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
    pub pricing_enabled: bool,
    pub pricing_note: String,
    pub privacy_policy_md: String,
    pub privacy_policy_updated_at: Option<DateTime<Utc>>,
    pub ms_store_url: String,
    pub site_enabled: bool,
    pub site_config: Json<ProductSiteConfig>,
    pub sort_order: i32,
    pub is_published: bool,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

/// 后台产品列表项（带版本数量、启用定价档位数与文档数）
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
    pub pricing_enabled: bool,
    pub pricing_note: String,
    pub privacy_policy_md: String,
    pub privacy_policy_updated_at: Option<DateTime<Utc>>,
    pub ms_store_url: String,
    pub site_enabled: bool,
    pub site_config: Json<ProductSiteConfig>,
    pub sort_order: i32,
    pub is_published: bool,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
    pub release_count: i64,
    pub pricing_plan_count: i64,
    pub doc_count: i64,
}

/// 产品文档完整行模型 (`product_docs`)
#[derive(Debug, Clone, Serialize, FromRow)]
pub struct ProductDoc {
    pub id: Uuid,
    pub product_id: Uuid,
    pub slug: String,
    pub category: String,
    pub title: String,
    pub summary: String,
    pub content_md: String,
    pub sort_order: i32,
    pub is_published: bool,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

/// 产品文档公开目录摘要（供文档侧边栏快速渲染，不含大体积正文）
#[derive(Debug, Clone, Serialize, FromRow)]
pub struct ProductDocSummary {
    pub id: Uuid,
    pub product_id: Uuid,
    pub slug: String,
    pub category: String,
    pub title: String,
    pub summary: String,
    pub sort_order: i32,
    pub updated_at: DateTime<Utc>,
}

/// 新增 / 更新产品文档请求
#[derive(Debug, Deserialize)]
pub struct UpsertProductDocRequest {
    pub slug: String,
    #[serde(default = "default_doc_category")]
    pub category: String,
    pub title: String,
    #[serde(default)]
    pub summary: String,
    #[serde(default)]
    pub content_md: String,
    #[serde(default = "default_sort_order")]
    pub sort_order: i32,
    #[serde(default)]
    pub is_published: bool,
}

fn default_doc_category() -> String {
    "使用说明".to_string()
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

/// 产品定价方案行模型 (`product_pricing_plans`)
#[derive(Debug, Clone, Serialize, FromRow)]
pub struct PricingPlan {
    pub id: Uuid,
    pub product_id: Uuid,
    pub tier_key: String,
    pub name: String,
    pub price_cents: i32,
    pub original_price_cents: Option<i32>,
    pub currency: String,
    pub billing_label: String,
    pub tagline: String,
    pub features: Vec<String>,
    pub is_recommended: bool,
    pub is_enabled: bool,
    pub checkout_urls: Json<BTreeMap<String, String>>,
    pub sort_order: i32,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

/// 后台读取/更新单产品定价配置聚合模型
#[derive(Debug, Clone, Serialize)]
pub struct ProductPricingConfig {
    pub product_id: Uuid,
    pub pricing_enabled: bool,
    pub pricing_note: String,
    pub plans: Vec<PricingPlan>,
}

/// 单条定价方案更新项
#[derive(Debug, Clone, Deserialize)]
pub struct UpsertPricingPlanItem {
    pub tier_key: String,
    pub name: String,
    pub price_cents: i32,
    #[serde(default)]
    pub original_price_cents: Option<i32>,
    #[serde(default = "default_currency")]
    pub currency: String,
    #[serde(default)]
    pub billing_label: String,
    #[serde(default)]
    pub tagline: String,
    #[serde(default)]
    pub features: Vec<String>,
    #[serde(default)]
    pub is_recommended: bool,
    #[serde(default = "default_true")]
    pub is_enabled: bool,
    #[serde(default)]
    pub checkout_urls: BTreeMap<String, String>,
    #[serde(default = "default_sort_order")]
    pub sort_order: i32,
}

/// 更新单产品定价总开关、说明与方案列表请求
#[derive(Debug, Deserialize)]
pub struct UpdateProductPricingRequest {
    pub pricing_enabled: bool,
    #[serde(default)]
    pub pricing_note: String,
    #[serde(default)]
    pub plans: Vec<UpsertPricingPlanItem>,
}

fn default_currency() -> String {
    "CNY".to_string()
}

/// 产品详情聚合响应（产品本体 + 倒序版本列表 + 启用中的定价方案）
#[derive(Debug, Clone, Serialize)]
pub struct ProductDetail {
    #[serde(flatten)]
    pub product: Product,
    pub releases: Vec<Release>,
    pub pricing_plans: Vec<PricingPlan>,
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
    #[serde(default)]
    pub pricing_enabled: bool,
    #[serde(default)]
    pub pricing_note: String,
    #[serde(default)]
    pub privacy_policy_md: String,
    #[serde(default)]
    pub ms_store_url: String,
    #[serde(default)]
    pub site_enabled: bool,
    #[serde(default)]
    pub site_config: Option<ProductSiteConfig>,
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

/// 校验定价档位标识
pub fn validate_pricing_tier_key(tier_key: &str) -> AppResult<()> {
    match tier_key {
        "trial_1d" | "monthly" | "yearly" | "lifetime" => Ok(()),
        _ => Err(AppError::BadRequest(
            "tier_key 仅允许 trial_1d、monthly、yearly 或 lifetime".to_string(),
        )),
    }
}

/// 校验单产品的定价方案列表（档位合法性、无重复、价格非负、名称非空）
pub fn validate_pricing_plans(plans: &[UpsertPricingPlanItem]) -> AppResult<()> {
    let mut seen = HashSet::with_capacity(plans.len());
    for plan in plans {
        let key = plan.tier_key.trim();
        validate_pricing_tier_key(key)?;
        if !seen.insert(key) {
            return Err(AppError::BadRequest(format!("存在重复的定价档位: {key}")));
        }
        if plan.name.trim().is_empty() {
            return Err(AppError::BadRequest(format!(
                "定价档位 {key} 的名称不能为空"
            )));
        }
        if plan.price_cents < 0 {
            return Err(AppError::BadRequest(format!(
                "定价档位 {key} 的价格不能为负数"
            )));
        }
        if let Some(orig) = plan.original_price_cents
            && orig < 0
        {
            return Err(AppError::BadRequest(format!(
                "定价档位 {key} 的原价不能为负数"
            )));
        }
    }
    Ok(())
}

/// 校验全局收款渠道配置（渠道 ID 合法唯一且名称非空）
pub fn validate_payment_methods(methods: &[PaymentMethodConfig]) -> AppResult<()> {
    let mut seen = HashSet::with_capacity(methods.len());
    for item in methods {
        let id = item.id.trim();
        let valid_id = !id.is_empty()
            && id.len() <= 32
            && id
                .bytes()
                .all(|b| b.is_ascii_lowercase() || b.is_ascii_digit() || matches!(b, b'-' | b'_'));
        if !valid_id {
            return Err(AppError::BadRequest(
                "收款渠道 id 仅允许小写字母、数字、下划线或连字符".to_string(),
            ));
        }
        if !seen.insert(id) {
            return Err(AppError::BadRequest(format!("存在重复的收款渠道: {id}")));
        }
        if item.name.trim().is_empty() {
            return Err(AppError::BadRequest(format!(
                "收款渠道 {id} 的名称不能为空"
            )));
        }
    }
    Ok(())
}

/// 校验首页展示策展配置（数量范围合法且各精选列表内无重复 UUID）
pub fn validate_home_config(cfg: &HomeDisplayConfig) -> AppResult<()> {
    for (field, val) in [
        ("products_limit", cfg.products_limit),
        ("articles_limit", cfg.articles_limit),
        ("notes_limit", cfg.notes_limit),
    ] {
        if !(0..=50).contains(&val) {
            return Err(AppError::BadRequest(format!("{field} 必须在 0 到 50 之间")));
        }
    }

    for (field, ids) in [
        ("featured_product_ids", &cfg.featured_product_ids),
        ("featured_article_ids", &cfg.featured_article_ids),
        ("featured_note_ids", &cfg.featured_note_ids),
    ] {
        let mut seen = HashSet::with_capacity(ids.len());
        for id in ids {
            if !seen.insert(*id) {
                return Err(AppError::BadRequest(format!("{field} 中存在重复项: {id}")));
            }
        }
    }

    Ok(())
}

/// 校验独立产品官网配置（风格白名单、强调色、主次按钮、媒体画廊、流程/对比与特性/FAQ 上限）
pub fn validate_site_config(cfg: &ProductSiteConfig) -> AppResult<()> {
    let theme = cfg.theme.trim();
    if !theme.is_empty() && !SITE_THEME_IDS.contains(&theme) {
        return Err(AppError::BadRequest("未知的官网风格".to_string()));
    }
    crate::validation::validate_hex_color(&cfg.accent_color)?;
    if cfg.media_items.len() > 8 {
        return Err(AppError::BadRequest(
            "多图/视频展示最多配置 8 项".to_string(),
        ));
    }
    for item in &cfg.media_items {
        let kind = item.kind.trim();
        if !matches!(kind, "" | "image" | "video") {
            return Err(AppError::BadRequest(
                "媒体展示类型仅允许 image 或 video".to_string(),
            ));
        }
        for (field, raw_url) in [
            ("媒体链接", &item.url),
            ("视频封面图链接", &item.poster_url),
        ] {
            let u = raw_url.trim();
            if !u.is_empty()
                && !(u.starts_with("https://") || u.starts_with("http://") || u.starts_with('/'))
            {
                return Err(AppError::BadRequest(format!(
                    "{field}需以 https://、http:// 或 / 开头"
                )));
            }
        }
    }
    if cfg.stats.len() > 3 {
        return Err(AppError::BadRequest("亮点数字最多 3 组".to_string()));
    }
    if cfg.primary_cta_label.trim().chars().count() > 16 {
        return Err(AppError::BadRequest("主按钮文字最多 16 个字".to_string()));
    }
    let cta_url = cfg.primary_cta_url.trim();
    if !cta_url.is_empty()
        && !(cta_url.starts_with("https://") || cta_url.starts_with("ms-windows-store://"))
    {
        return Err(AppError::BadRequest(
            "主按钮链接需以 https:// 或 ms-windows-store:// 开头".to_string(),
        ));
    }
    if cfg.secondary_cta_label.trim().chars().count() > 16 {
        return Err(AppError::BadRequest("次按钮文字最多 16 个字".to_string()));
    }
    let secondary_url = cfg.secondary_cta_url.trim();
    if !secondary_url.is_empty()
        && !(secondary_url.starts_with("https://")
            || secondary_url.starts_with("ms-windows-store://"))
    {
        return Err(AppError::BadRequest(
            "次按钮链接需以 https:// 或 ms-windows-store:// 开头".to_string(),
        ));
    }
    if cfg.install_command.trim().chars().count() > 200 {
        return Err(AppError::BadRequest("安装命令最多 200 个字符".to_string()));
    }
    if cfg.features.len() > 24 {
        return Err(AppError::BadRequest(
            "独立官网核心特性最多配置 24 条".to_string(),
        ));
    }
    if cfg.workflow_steps.len() > 4 {
        return Err(AppError::BadRequest(
            "工作原理步骤最多配置 4 步".to_string(),
        ));
    }
    if cfg.comparison.rows.len() > 8 {
        return Err(AppError::BadRequest("方案对比最多配置 8 行".to_string()));
    }
    if cfg.faqs.len() > 30 {
        return Err(AppError::BadRequest(
            "独立官网常见问题最多配置 30 条".to_string(),
        ));
    }
    Ok(())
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

    #[test]
    fn pricing_plans_validation_enforces_tiers_uniqueness_and_non_negative_prices() {
        let sample = |tier_key: &str, price_cents: i32| UpsertPricingPlanItem {
            tier_key: tier_key.to_string(),
            name: "测试方案".to_string(),
            price_cents,
            original_price_cents: None,
            currency: "CNY".to_string(),
            billing_label: "/ 月".to_string(),
            tagline: String::new(),
            features: vec!["全功能授权".to_string()],
            is_recommended: false,
            is_enabled: true,
            checkout_urls: BTreeMap::new(),
            sort_order: 10,
        };

        assert!(
            validate_pricing_plans(&[
                sample("trial_1d", 100),
                sample("monthly", 1900),
                sample("yearly", 16800),
                sample("lifetime", 39900),
            ])
            .is_ok()
        );

        // 禁止未知档位
        assert!(validate_pricing_plans(&[sample("weekly", 500)]).is_err());
        // 禁止重复档位
        assert!(
            validate_pricing_plans(&[sample("monthly", 1900), sample("monthly", 2900)]).is_err()
        );
        // 禁止负价格
        assert!(validate_pricing_plans(&[sample("monthly", -1)]).is_err());
    }

    #[test]
    fn payment_methods_validation_enforces_id_and_uniqueness() {
        let ok = vec![
            PaymentMethodConfig {
                id: "alipay".to_string(),
                name: "支付宝".to_string(),
                enabled: true,
                qr_url: String::new(),
                checkout_url: String::new(),
                instructions: String::new(),
            },
            PaymentMethodConfig {
                id: "wechat".to_string(),
                name: "微信支付".to_string(),
                enabled: true,
                qr_url: String::new(),
                checkout_url: String::new(),
                instructions: String::new(),
            },
        ];
        assert!(validate_payment_methods(&ok).is_ok());

        let mut dup = ok.clone();
        dup.push(ok[0].clone());
        assert!(validate_payment_methods(&dup).is_err());

        let bad_id = vec![PaymentMethodConfig {
            id: "AliPay!".to_string(),
            name: "支付宝".to_string(),
            enabled: true,
            qr_url: String::new(),
            checkout_url: String::new(),
            instructions: String::new(),
        }];
        assert!(validate_payment_methods(&bad_id).is_err());
    }

    #[test]
    fn home_config_validation_checks_limits_and_unique_ids() {
        let id1 = Uuid::new_v4();
        let id2 = Uuid::new_v4();
        let valid = HomeDisplayConfig {
            products_limit: 5,
            featured_product_ids: vec![id1, id2],
            articles_limit: 4,
            featured_article_ids: vec![id1],
            notes_limit: 3,
            featured_note_ids: vec![],
        };
        assert!(validate_home_config(&valid).is_ok());

        let mut bad_limit = valid.clone();
        bad_limit.products_limit = -1;
        assert!(validate_home_config(&bad_limit).is_err());

        let mut too_large = valid.clone();
        too_large.articles_limit = 51;
        assert!(validate_home_config(&too_large).is_err());

        let mut dup_ids = valid;
        dup_ids.featured_product_ids = vec![id1, id1];
        assert!(validate_home_config(&dup_ids).is_err());
    }

    #[test]
    fn product_site_config_defaults_and_validation_work() {
        let parsed: ProductSiteConfig = serde_json::from_str("{}").expect("空 JSON 应反序列化成功");
        assert!(parsed.theme.is_empty());
        assert!(parsed.accent_color.is_empty());
        assert!(parsed.stats.is_empty());
        assert!(parsed.primary_cta_label.is_empty());
        assert!(parsed.primary_cta_url.is_empty());
        assert!(parsed.cta_title.is_empty());
        assert!(parsed.features.is_empty());
        assert!(validate_site_config(&parsed).is_ok());

        let mut bad_color = parsed.clone();
        bad_color.accent_color = "javascript:alert(1)".to_string();
        assert!(validate_site_config(&bad_color).is_err());

        let mut bad_theme = parsed.clone();
        bad_theme.theme = "paper".to_string();
        assert!(validate_site_config(&bad_theme).is_err());

        let mut too_many_stats = parsed.clone();
        too_many_stats.stats = vec![
            ProductSiteStat::default(),
            ProductSiteStat::default(),
            ProductSiteStat::default(),
            ProductSiteStat::default(),
        ];
        assert!(validate_site_config(&too_many_stats).is_err());

        let mut bad_cta_url = parsed.clone();
        bad_cta_url.primary_cta_url = "javascript:alert(1)".to_string();
        assert!(validate_site_config(&bad_cta_url).is_err());

        let mut long_cta_label = parsed.clone();
        long_cta_label.primary_cta_label = "一二三四五六七八九十一二三四五六七".to_string();
        assert!(validate_site_config(&long_cta_label).is_err());

        let mut bad_media_kind = parsed.clone();
        bad_media_kind.media_items = vec![ProductSiteMediaItem {
            kind: "flash".to_string(),
            url: "https://example.com/a.swf".to_string(),
            ..ProductSiteMediaItem::default()
        }];
        assert!(validate_site_config(&bad_media_kind).is_err());

        let mut bad_media_url = parsed.clone();
        bad_media_url.media_items = vec![ProductSiteMediaItem {
            kind: "image".to_string(),
            url: "javascript:alert(1)".to_string(),
            ..ProductSiteMediaItem::default()
        }];
        assert!(validate_site_config(&bad_media_url).is_err());

        let mut bad_secondary_url = parsed.clone();
        bad_secondary_url.secondary_cta_url = "ftp://example.com/pkg".to_string();
        assert!(validate_site_config(&bad_secondary_url).is_err());

        let mut too_many_steps = parsed.clone();
        too_many_steps.workflow_steps = vec![ProductSiteStep::default(); 5];
        assert!(validate_site_config(&too_many_steps).is_err());

        let mut too_many_cmp = parsed.clone();
        too_many_cmp.comparison.rows = vec![ProductSiteComparisonRow::default(); 9];
        assert!(validate_site_config(&too_many_cmp).is_err());

        let valid_full = ProductSiteConfig {
            theme: "mesh".to_string(),
            accent_color: "#2563eb".to_string(),
            media_items: vec![
                ProductSiteMediaItem {
                    kind: "image".to_string(),
                    label: "空间分析".to_string(),
                    url: "https://example.com/space.webp".to_string(),
                    poster_url: String::new(),
                    caption: "逐层定位大文件".to_string(),
                },
                ProductSiteMediaItem {
                    kind: "video".to_string(),
                    label: "10秒演示".to_string(),
                    url: "https://example.com/demo.mp4".to_string(),
                    poster_url: "https://example.com/poster.webp".to_string(),
                    caption: "静音循环预览".to_string(),
                },
            ],
            stats: vec![ProductSiteStat {
                value: "7 天".to_string(),
                label: "删错文件可找回".to_string(),
            }],
            primary_cta_label: "立即获取".to_string(),
            primary_cta_url: "ms-windows-store://pdp/?productid=12345".to_string(),
            secondary_cta_label: "GitHub 下载".to_string(),
            secondary_cta_url: "https://github.com/lijianqiao/ZephBar/releases".to_string(),
            install_command: "winget install lijianqiao.ZephBar".to_string(),
            install_hint: "Windows 10/11 x64 · ~2.5 MB".to_string(),
            cta_title: "把 C 盘空间安全地要回来".to_string(),
            features: vec![ProductSiteFeature {
                badge: "空间".to_string(),
                title: "全盘扫描".to_string(),
                description: "按目录逐层定位大文件".to_string(),
                image_url: "https://example.com/feat.png".to_string(),
            }],
            workflow_steps: vec![ProductSiteStep {
                title: "扫描目录".to_string(),
                description: "秒级定位占用最多的文件夹".to_string(),
            }],
            comparison: ProductSiteComparison {
                title: "为什么选择轻盘".to_string(),
                baseline_label: "传统清理工具".to_string(),
                product_label: "轻盘".to_string(),
                rows: vec![ProductSiteComparisonRow {
                    topic: "误删保护".to_string(),
                    baseline: "直接永久删除".to_string(),
                    product: "7 天隔离区随时还原".to_string(),
                }],
            },
            ..parsed
        };
        assert!(validate_site_config(&valid_full).is_ok());

        // 序列化后再反序列化应完整保留新字段
        let roundtrip: ProductSiteConfig =
            serde_json::from_str(&serde_json::to_string(&valid_full).unwrap()).unwrap();
        assert_eq!(roundtrip, valid_full);
    }
}
