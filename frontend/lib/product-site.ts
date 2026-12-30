/**
 * 独立产品官网与文档中心共享工具函数
 *
 * 职责说明：
 * 1. 标准化 `ProductSiteConfig`（兜底默认值与合法色值），确保前后台读写结构一致；
 * 2. 统一推导主按钮 `resolvePrimaryCta`、平台文案、特性大字与定价摘要档位；
 * 3. 提供中英文兼容的 Markdown 标题锚点生成（`slugifyHeading`）与页内 TOC 提取（`extractMarkdownToc`）；
 * 4. 将文档列表按分类分组并计算上一篇 / 下一篇导航。
 */

import type {
  PricingPlan,
  ProductDetail,
  ProductDocSummary,
  ProductSiteComparison,
  ProductSiteConfig,
  ProductSiteFeature,
  ProductSiteMediaItem,
} from "./types"

export const DEFAULT_PRODUCT_ACCENT = "#cc785c"
export const MAIN_SITE_DOMAIN = "anqworks.cc"
export const MAIN_SITE_ORIGIN = `https://${MAIN_SITE_DOMAIN}`

const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/

export const DEFAULT_PRODUCT_COMPARISON: ProductSiteComparison = {
  title: "",
  baseline_label: "",
  product_label: "",
  rows: [],
}

export const DEFAULT_PRODUCT_SITE_CONFIG: ProductSiteConfig = {
  theme: "",
  accent_color: "",
  logo_url: "",
  hero_badge: "",
  hero_title: "",
  hero_subtitle: "",
  hero_image_url: "",
  media_items: [],
  stats: [],
  primary_cta_label: "",
  primary_cta_url: "",
  secondary_cta_label: "",
  secondary_cta_url: "",
  install_command: "",
  install_hint: "",
  cta_title: "",
  features: [],
  workflow_steps: [],
  comparison: { ...DEFAULT_PRODUCT_COMPARISON, rows: [] },
  faqs: [],
  feedback_url: "",
  contact_email: "",
  terms_md: "",
}

export const DOC_CATEGORY_PRESETS = [
  "快速上手",
  "使用说明",
  "开发文档",
  "常见问题",
] as const

/** 清洗并补全独立官网配置，防止缺字段或非法色值导致渲染异常 */
export function normalizeProductSiteConfig(
  raw?: Partial<ProductSiteConfig> | null
): ProductSiteConfig {
  const accentRaw = raw?.accent_color?.trim() ?? ""
  const rawCmp = raw?.comparison
  return {
    theme: raw?.theme?.trim() ?? "",
    accent_color: HEX_COLOR_RE.test(accentRaw) ? accentRaw : "",
    logo_url: raw?.logo_url?.trim() ?? "",
    hero_badge: raw?.hero_badge?.trim() ?? "",
    hero_title: raw?.hero_title?.trim() ?? "",
    hero_subtitle: raw?.hero_subtitle?.trim() ?? "",
    hero_image_url: raw?.hero_image_url?.trim() ?? "",
    media_items: Array.isArray(raw?.media_items)
      ? raw.media_items.slice(0, 8).map((item) => ({
          kind: item?.kind === "video" ? "video" : "image",
          label: item?.label?.trim() ?? "",
          url: item?.url?.trim() ?? "",
          poster_url: item?.poster_url?.trim() ?? "",
          caption: item?.caption?.trim() ?? "",
        }))
      : [],
    stats: Array.isArray(raw?.stats)
      ? raw.stats.slice(0, 3).map((s) => ({
          value: s?.value ?? "",
          label: s?.label ?? "",
        }))
      : [],
    primary_cta_label: raw?.primary_cta_label?.trim() ?? "",
    primary_cta_url: raw?.primary_cta_url?.trim() ?? "",
    secondary_cta_label: raw?.secondary_cta_label?.trim() ?? "",
    secondary_cta_url: raw?.secondary_cta_url?.trim() ?? "",
    install_command: raw?.install_command?.trim() ?? "",
    install_hint: raw?.install_hint?.trim() ?? "",
    cta_title: raw?.cta_title?.trim() ?? "",
    features: Array.isArray(raw?.features)
      ? raw.features.map((f) => ({
          badge: f?.badge ?? "",
          title: f?.title ?? "",
          description: f?.description ?? "",
          image_url: f?.image_url ?? "",
        }))
      : [],
    workflow_steps: Array.isArray(raw?.workflow_steps)
      ? raw.workflow_steps.slice(0, 4).map((step) => ({
          title: step?.title ?? "",
          description: step?.description ?? "",
        }))
      : [],
    comparison: {
      title: rawCmp?.title?.trim() ?? "",
      baseline_label: rawCmp?.baseline_label?.trim() ?? "",
      product_label: rawCmp?.product_label?.trim() ?? "",
      rows: Array.isArray(rawCmp?.rows)
        ? rawCmp.rows.slice(0, 8).map((row) => ({
            topic: row?.topic ?? "",
            baseline: row?.baseline ?? "",
            product: row?.product ?? "",
          }))
        : [],
    },
    faqs: Array.isArray(raw?.faqs)
      ? raw.faqs.map((item) => ({
          question: item?.question ?? "",
          answer: item?.answer ?? "",
        }))
      : [],
    feedback_url: raw?.feedback_url?.trim() ?? "",
    contact_email: raw?.contact_email?.trim() ?? "",
    terms_md: raw?.terms_md ?? "",
  }
}

/**
 * 解析首页主视觉展示媒体列表：
 * 优先使用 `siteConfig.media_items` 中已填 URL 的项；
 * 若为空则无缝回退至单张 `hero_image_url || product.cover_url`，保证已有站点零变化。
 */
export function resolveVisualMediaItems(
  product: Pick<ProductDetail, "cover_url">,
  siteConfig: Pick<ProductSiteConfig, "hero_image_url" | "media_items">
): ProductSiteMediaItem[] {
  const configured = siteConfig.media_items.filter((item) =>
    Boolean(item.url.trim())
  )
  if (configured.length > 0) {
    return configured
  }
  const fallbackImg =
    siteConfig.hero_image_url.trim() || product.cover_url.trim()
  if (!fallbackImg) return []
  return [
    {
      kind: "image",
      label: "",
      url: fallbackImg,
      poster_url: "",
      caption: "",
    },
  ]
}

/**
 * 生成独立产品官网首页的结构化数据（JSON-LD）：
 * - 始终包含 `SoftwareApplication`（自动填入名称、版本、平台、封面与价格/免费信息）；
 * - 当配置了有效 FAQ 时，追加 `FAQPage` 提升搜索结果展示丰富度。
 */
export function buildProductSiteJsonLd(
  product: ProductDetail,
  siteConfig: ProductSiteConfig,
  canonicalOrigin: string
): Record<string, unknown> {
  const media = resolveVisualMediaItems(product, siteConfig)
  const previewImage =
    media.find((m) => m.kind === "image")?.url ||
    media.find((m) => m.poster_url)?.poster_url ||
    siteConfig.logo_url ||
    product.cover_url

  const enabledPlans = product.pricing_enabled
    ? (product.pricing_plans ?? []).filter((p) => p.is_enabled)
    : []

  const offers = (() => {
    if (enabledPlans.length === 0) {
      return {
        "@type": "Offer",
        price: "0",
        priceCurrency: "CNY",
      }
    }
    const currency = enabledPlans[0]?.currency || "CNY"
    const prices = enabledPlans.map((p) => Number((p.price_cents / 100).toFixed(2)))
    if (prices.length === 1) {
      return {
        "@type": "Offer",
        price: String(prices[0]),
        priceCurrency: currency,
      }
    }
    return {
      "@type": "AggregateOffer",
      lowPrice: String(Math.min(...prices)),
      highPrice: String(Math.max(...prices)),
      priceCurrency: currency,
      offerCount: enabledPlans.length,
    }
  })()

  const softwareNode: Record<string, unknown> = {
    "@type": "SoftwareApplication",
    name: product.name,
    description: siteConfig.hero_subtitle || product.summary,
    url: canonicalOrigin,
    applicationCategory: "UtilitiesApplication",
    ...(product.latest_version
      ? { softwareVersion: product.latest_version }
      : {}),
    ...(product.platforms.length > 0
      ? { operatingSystem: product.platforms.join(", ") }
      : {}),
    ...(previewImage ? { image: previewImage } : {}),
    offers,
    author: {
      "@type": "Person",
      name: "lijianqiao",
      url: MAIN_SITE_ORIGIN,
    },
  }

  const graph: Array<Record<string, unknown>> = [softwareNode]

  const validFaqs = siteConfig.faqs
    .filter((item) => item.question.trim() && item.answer.trim())
    .slice(0, 10)
  if (validFaqs.length > 0) {
    graph.push({
      "@type": "FAQPage",
      mainEntity: validFaqs.map((item) => ({
        "@type": "Question",
        name: item.question.trim(),
        acceptedAnswer: {
          "@type": "Answer",
          text: item.answer.trim(),
        },
      })),
    })
  }

  return {
    "@context": "https://schema.org",
    "@graph": graph,
  }
}

/** 返回产品显式覆盖的主题强调色；留空返回 null，由所选风格的 `--site-accent` 决定 */
export function resolveProductAccent(
  cfg?: Partial<ProductSiteConfig> | null
): string | null {
  const normalized = cfg?.accent_color?.trim() ?? ""
  return HEX_COLOR_RE.test(normalized) ? normalized : null
}

export interface PrimaryCta {
  href: string
  label: string
  isStore: boolean
}

/**
 * 统一推导独立官网主按钮（导航栏、首屏、结尾行动区共用）：
 * 优先级：后台自定义 primary_cta_url → 微软商店 ms_store_url → 下载直链 download_url → GitHub 仓库 → 无按钮
 */
export function resolvePrimaryCta(
  product: Pick<
    ProductDetail,
    "ms_store_url" | "download_url" | "github_repo"
  >,
  cfg: Pick<ProductSiteConfig, "primary_cta_label" | "primary_cta_url">,
  shortName: string
): PrimaryCta | null {
  if (cfg.primary_cta_url) {
    return {
      href: cfg.primary_cta_url,
      label: cfg.primary_cta_label || `获取 ${shortName}`,
      isStore:
        cfg.primary_cta_url === product.ms_store_url ||
        cfg.primary_cta_url.startsWith("ms-windows-store://"),
    }
  }
  if (product.ms_store_url) {
    return {
      href: product.ms_store_url,
      label: cfg.primary_cta_label || "在 Microsoft Store 获取",
      isStore: true,
    }
  }
  if (product.download_url) {
    return {
      href: product.download_url,
      label: cfg.primary_cta_label || `下载 ${shortName}`,
      isStore: false,
    }
  }
  if (product.github_repo) {
    return {
      href: `https://github.com/${product.github_repo}`,
      label: cfg.primary_cta_label || "在 GitHub 查看",
      isStore: false,
    }
  }
  return null
}

/** 格式化平台列表：最多显示 3 个，超出自动追加「等」 */
export function formatPlatformsLine(platforms: string[]): string {
  const clean = platforms.map((p) => p.trim()).filter(Boolean)
  if (clean.length === 0) return ""
  if (clean.length <= 3) return clean.join(" · ")
  return `${clean.slice(0, 3).join(" · ")} 等`
}

/** 特性未配图时展示的大字：优先 badge，空时取标题首字 */
export function getFeatureGlyph(feat: ProductSiteFeature): string {
  const b = feat.badge.trim()
  if (b) return b
  const t = feat.title.trim()
  return t ? Array.from(t)[0] ?? "·" : "·"
}

/** 提取更新日志第一行纯文本（剥离 Markdown 标记符号） */
export function stripMarkdownFirstLine(md: string): string {
  const lines = md
    .split(/\r?\n/)
    .map((l) =>
      l
        .replace(/^#{1,6}\s+/, "")
        .replace(/^[-*+]\s+/, "")
        .replace(/^\d+\.\s+/, "")
        .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
        .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
        .replace(/[*_`>~]/g, "")
        .trim()
    )
    .filter(Boolean)
  return lines[0] ?? "常规稳定性优化与细节改进。"
}

/** 清洗定价特性行首误填的列表符号（如 "- " / "• " / "* "），并切分 **加粗** 片段供安全渲染 */
export function parseFeatureSegments(
  raw: string
): Array<{ text: string; bold: boolean }> {
  const cleaned = raw.trim().replace(/^[-*•·]\s+/, "")
  if (!cleaned) return []
  const parts = cleaned.split(/(\*\*[^*]+\*\*)/g).filter(Boolean)
  return parts.map((seg) =>
    seg.startsWith("**") && seg.endsWith("**") && seg.length > 4
      ? { text: seg.slice(2, -2), bold: true }
      : { text: seg, bold: false }
  )
}

/** 仅返回去除列表符号与加粗标记后的纯文本（用于对比表去重键） */
export function cleanFeaturePlainText(raw: string): string {
  return raw
    .trim()
    .replace(/^[-*•·]\s+/, "")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .trim()
}

/** 从启用的定价档位中挑选首页展示的最多 2 档（优先保留推荐档 + 另一档） */
export function pickPreviewPlans(product: ProductDetail): PricingPlan[] {
  if (!product.pricing_enabled) return []
  const enabled = (product.pricing_plans ?? []).filter((p) => p.is_enabled)
  if (enabled.length <= 2) return enabled
  const recommended = enabled.find((p) => p.is_recommended)
  if (!recommended) return enabled.slice(0, 2)
  const other = enabled.find((p) => p.id !== recommended.id)
  if (!other) return [recommended]
  // 保持较低价格在左、推荐高阶档在右
  return other.price_cents <= recommended.price_cents
    ? [other, recommended]
    : [recommended, other]
}

/** 生成产品独立官网的完整线上地址 */
export function getProductSiteUrl(slug: string): string {
  return `https://${slug}.${MAIN_SITE_DOMAIN}`
}

/** 根据子域名模式计算站内链接前缀：子域名直接根路径 `""`，主域预览走 `/sites/<slug>` */
export function getSiteLink(basePath: string, subpath = "/"): string {
  const cleanSub = subpath.startsWith("/") ? subpath : `/${subpath}`
  if (!basePath) return cleanSub
  return cleanSub === "/" ? basePath : `${basePath}${cleanSub}`
}

/** 提取产品短名（去掉括号里的中文副名或英文补充） */
export function getProductShortName(name: string): string {
  return name.replace(/（.*?）|\(.*?\)/g, "").trim() || name
}

/** 生成中英文兼容的确定性标题锚点 ID */
export function slugifyHeading(rawText: string): string {
  const cleaned = rawText
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/[`*_~]/g, "")
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
  return cleaned || "section"
}

export interface TocHeading {
  id: string
  level: 2 | 3
  text: string
}

/** 从 Markdown 源码提取 H2 / H3 页内大纲（自动忽略代码块内的 `#` 注释） */
export function extractMarkdownToc(markdown: string): TocHeading[] {
  const lines = markdown.split(/\r?\n/)
  const result: TocHeading[] = []
  const seen = new Map<string, number>()
  let inFence = false

  for (const line of lines) {
    if (/^\s*(?:```|~~~)/.test(line)) {
      inFence = !inFence
      continue
    }
    if (inFence) continue

    const match = /^(#{2,3})\s+(.+?)\s*#*$/.exec(line)
    if (!match) continue

    const level = match[1].length as 2 | 3
    const text = match[2]
      .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
      .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
      .replace(/[`*_~]/g, "")
      .trim()

    if (!text) continue

    const baseId = slugifyHeading(text)
    const count = seen.get(baseId) ?? 0
    seen.set(baseId, count + 1)
    const id = count === 0 ? baseId : `${baseId}-${count + 1}`

    result.push({ id, level, text })
  }

  return result
}

export interface DocCategoryGroup {
  category: string
  docs: ProductDocSummary[]
}

/** 按首次出现顺序将已排序的文档摘要按分类分组，同时保持分类内原顺序 */
export function groupDocsByCategory(docs: ProductDocSummary[]): DocCategoryGroup[] {
  const groups = new Map<string, ProductDocSummary[]>()
  for (const doc of docs) {
    const cat = doc.category?.trim() || "使用说明"
    const list = groups.get(cat)
    if (list) {
      list.push(doc)
    } else {
      groups.set(cat, [doc])
    }
  }
  return Array.from(groups.entries()).map(([category, list]) => ({
    category,
    docs: list,
  }))
}

/** 计算文档在平铺顺序中的上一篇与下一篇 */
export function getPrevNextDocs(
  docs: ProductDocSummary[],
  currentSlug: string
): { prev: ProductDocSummary | null; next: ProductDocSummary | null } {
  const ordered = groupDocsByCategory(docs).flatMap((g) => g.docs)
  const idx = ordered.findIndex((d) => d.slug === currentSlug)
  if (idx === -1) return { prev: null, next: null }
  return {
    prev: idx > 0 ? ordered[idx - 1] : null,
    next: idx < ordered.length - 1 ? ordered[idx + 1] : null,
  }
}

/** 生成默认服务条款 Markdown 模板 */
export function buildTermsTemplate(productName: string): string {
  const name = productName.trim() || "本产品"
  return `## 1. 服务接受

欢迎使用 **${name}**。当你下载、安装或使用本软件及相关文档服务时，即表示你已阅读并同意本服务条款。

## 2. 许可与使用范围

- **个人与合法用途**：在遵守适用法律法规的前提下，你可以在授权范围内自由使用 ${name}。
- **禁止滥用**：请勿对付费授权机制进行恶意破解、二次倒卖或将其用于任何违法违规用途。

## 3. 付费订阅与买断说明（如适用）

- 若本产品提供付费方案，具体价格与权益以产品定价页实时公示为准。
- 购买后请妥善保管激活信息或收据，如有疑问可通过官网公布的联系方式申请协助。

## 4. 免责声明

- ${name} 按「现状（AS IS）」提供，开发者会尽力保障软件稳定性与数据安全，但不对因不可抗力、第三方环境异常或误操作造成的间接损失承担责任。

## 5. 条款更新

- 随着产品演进，本条款可能会适时修订并在本页公布。继续使用本产品即视为同意修订后的条款。`
}
