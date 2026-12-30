/**
 * AnqWorks 前后端共享数据类型定义（严格对齐 backend/src/models/mod.rs）
 */

export interface SocialLink {
  label: string
  url: string
}

export interface PaymentMethodConfig {
  id: string
  name: string
  enabled: boolean
  qr_url: string
  checkout_url: string
  instructions: string
}

export interface HomeDisplayConfig {
  products_limit: number
  featured_product_ids: string[]
  articles_limit: number
  featured_article_ids: string[]
  notes_limit: number
  featured_note_ids: string[]
}

export interface SiteProfile {
  id: number
  display_name: string
  headline: string
  bio_md: string
  avatar_url: string
  status_text: string
  social_links: SocialLink[]
  payment_methods: PaymentMethodConfig[]
  home_config?: HomeDisplayConfig
  updated_at: string
}

export type ProductStatus = "published" | "beta" | "wip"

export type PricingTierKey = "trial_1d" | "monthly" | "yearly" | "lifetime"

export interface PricingPlan {
  id: string
  product_id: string
  tier_key: PricingTierKey
  name: string
  price_cents: number
  original_price_cents: number | null
  currency: string
  billing_label: string
  tagline: string
  features: string[]
  is_recommended: boolean
  is_enabled: boolean
  checkout_urls: Record<string, string>
  sort_order: number
  created_at: string
  updated_at: string
}

export interface ProductPricingConfig {
  product_id: string
  pricing_enabled: boolean
  pricing_note: string
  plans: PricingPlan[]
}

export interface ProductSiteStat {
  value: string
  label: string
}

export interface ProductSiteFeature {
  badge: string
  title: string
  description: string
  image_url: string
}

export interface ProductSiteFaq {
  question: string
  answer: string
}

export type ProductSiteMediaKind = "image" | "video"

export interface ProductSiteMediaItem {
  kind: ProductSiteMediaKind
  label: string
  url: string
  poster_url: string
  caption: string
}

export interface ProductSiteStep {
  title: string
  description: string
}

export interface ProductSiteComparisonRow {
  topic: string
  baseline: string
  product: string
}

export interface ProductSiteComparison {
  title: string
  baseline_label: string
  product_label: string
  rows: ProductSiteComparisonRow[]
}

export interface ProductSiteConfig {
  theme: string
  accent_color: string
  logo_url: string
  hero_badge: string
  hero_title: string
  hero_subtitle: string
  hero_image_url: string
  media_items: ProductSiteMediaItem[]
  stats: ProductSiteStat[]
  primary_cta_label: string
  primary_cta_url: string
  secondary_cta_label: string
  secondary_cta_url: string
  install_command: string
  install_hint: string
  cta_title: string
  features: ProductSiteFeature[]
  workflow_steps: ProductSiteStep[]
  comparison: ProductSiteComparison
  faqs: ProductSiteFaq[]
  feedback_url: string
  contact_email: string
  terms_md: string
}

export interface ProductDocSummary {
  id: string
  product_id: string
  slug: string
  category: string
  title: string
  summary: string
  sort_order: number
  updated_at: string
}

export interface ProductDoc extends ProductDocSummary {
  content_md: string
  is_published: boolean
  created_at: string
}

export interface Product {
  id: string
  slug: string
  name: string
  summary: string
  description_md: string
  status: ProductStatus
  platforms: string[]
  github_repo: string
  download_url: string
  cover_url: string
  model_url: string
  latest_version: string
  pricing_enabled: boolean
  pricing_note: string
  privacy_policy_md: string
  privacy_policy_updated_at: string | null
  ms_store_url: string
  site_enabled: boolean
  site_config?: ProductSiteConfig
  sort_order: number
  is_published: boolean
  created_at: string
  updated_at: string
}

export interface AdminProductItem extends Product {
  release_count: number
  pricing_plan_count: number
  doc_count: number
}

export interface Release {
  id: string
  product_id: string
  version: string
  release_date: string
  changelog_md: string
  release_url: string
  created_at: string
}

export interface ProductDetail extends Product {
  releases: Release[]
  pricing_plans: PricingPlan[]
}

export type PostKind = "article" | "note"

export interface Post {
  id: string
  slug: string
  title: string
  kind: PostKind
  summary: string
  content_md: string
  tags: string[]
  is_published: boolean
  is_pinned: boolean
  published_at: string | null
  created_at: string
  updated_at: string
}

export interface AuthMe {
  authenticated: boolean
  github_id: number
  login: string
}

export interface SyncGithubResult {
  synced_count: number
  latest_version: string | null
  download_url: string | null
}

export interface UploadResult {
  url: string
  path: string
  content_type: string
  size_bytes: number
}

export interface UpdateProfileInput {
  display_name: string
  headline: string
  bio_md: string
  avatar_url: string
  status_text: string
  social_links: SocialLink[]
  payment_methods?: PaymentMethodConfig[]
  home_config?: HomeDisplayConfig
}

export interface UpsertProductInput {
  slug: string
  name: string
  summary: string
  description_md: string
  status: ProductStatus
  platforms: string[]
  github_repo: string
  download_url: string
  cover_url: string
  model_url: string
  latest_version: string
  pricing_enabled?: boolean
  pricing_note?: string
  privacy_policy_md?: string
  ms_store_url?: string
  site_enabled?: boolean
  site_config?: ProductSiteConfig
  sort_order: number
  is_published: boolean
}

export interface UpsertProductDocInput {
  slug: string
  category: string
  title: string
  summary: string
  content_md: string
  sort_order: number
  is_published: boolean
}

export interface UpsertPricingPlanInput {
  tier_key: PricingTierKey
  name: string
  price_cents: number
  original_price_cents: number | null
  currency: string
  billing_label: string
  tagline: string
  features: string[]
  is_recommended: boolean
  is_enabled: boolean
  checkout_urls: Record<string, string>
  sort_order: number
}

export interface UpdateProductPricingInput {
  pricing_enabled: boolean
  pricing_note: string
  plans: UpsertPricingPlanInput[]
}

export interface UpsertReleaseInput {
  version: string
  release_date?: string
  changelog_md: string
  release_url: string
}

export interface UpsertPostInput {
  slug: string
  title: string
  kind: PostKind
  summary: string
  content_md: string
  tags: string[]
  is_published: boolean
  is_pinned: boolean
}
