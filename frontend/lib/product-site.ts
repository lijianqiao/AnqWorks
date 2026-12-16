/**
 * 独立产品官网与文档中心共享工具函数
 *
 * 职责说明：
 * 1. 标准化 `ProductSiteConfig`（兜底默认强调色与空数组），确保前后台读写结构一致；
 * 2. 统一拼装独立官网地址（`https://<slug>.anqworks.cc`）与路由前缀；
 * 3. 提供中英文兼容的 Markdown 标题锚点生成（`slugifyHeading`）与页内 TOC 提取（`extractMarkdownToc`）；
 * 4. 将文档列表按分类分组并计算上一篇 / 下一篇导航。
 */

import type { ProductDocSummary, ProductSiteConfig } from "./types"

export const DEFAULT_PRODUCT_ACCENT = "#cc785c"
export const MAIN_SITE_DOMAIN = "anqworks.cc"
export const MAIN_SITE_ORIGIN = `https://${MAIN_SITE_DOMAIN}`

const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/

export const DEFAULT_PRODUCT_SITE_CONFIG: ProductSiteConfig = {
  accent_color: "",
  logo_url: "",
  hero_badge: "",
  hero_title: "",
  hero_subtitle: "",
  hero_image_url: "",
  features: [],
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
  return {
    accent_color: HEX_COLOR_RE.test(accentRaw) ? accentRaw : "",
    logo_url: raw?.logo_url?.trim() ?? "",
    hero_badge: raw?.hero_badge?.trim() ?? "",
    hero_title: raw?.hero_title?.trim() ?? "",
    hero_subtitle: raw?.hero_subtitle?.trim() ?? "",
    hero_image_url: raw?.hero_image_url?.trim() ?? "",
    features: Array.isArray(raw?.features)
      ? raw.features.map((f) => ({
          badge: f?.badge ?? "",
          title: f?.title ?? "",
          description: f?.description ?? "",
        }))
      : [],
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

/** 返回产品生效的主题强调色（未配置或非法时回退默认陶土珊瑚红） */
export function resolveProductAccent(cfg?: Partial<ProductSiteConfig> | null): string {
  const normalized = cfg?.accent_color?.trim() ?? ""
  return HEX_COLOR_RE.test(normalized) ? normalized : DEFAULT_PRODUCT_ACCENT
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
