/**
 * 产品独立官网 · 风格注册表（放置位置：frontend/lib/site-themes.ts）
 *
 * 职责说明：
 * 1. 定义 10 套风格的 id、中文名、浅/深分组和后台选择器用的色块；
 * 2. 定义每套风格首页模块的顺序与各模块变体，ProductSiteHomePage 按它拼页面；
 * 3. 提供 theme 字段的兜底解析（空或非法值回退 classic，即现有样式）；
 * 4. 提供强调色覆盖时的按钮文字色计算与对比度检查（后台编辑器和前台共用）。
 *
 * 颜色真值在 app/sites/site-themes.css，这里的 swatch 只给后台预览用，改色时两处一起改。
 */

export const SITE_THEME_IDS = [
  "stage",
  "slant",
  "notes",
  "round",
  "full",
  "slate",
  "cmd",
  "vinyl",
  "ink",
  "mesh",
] as const

export type SiteThemeId = (typeof SITE_THEME_IDS)[number]

/** classic 不对外作为风格，只在 site_config.theme 为空时兜底，保持现有站点不变 */
export type SiteThemeKey = SiteThemeId | "classic"

export interface SiteThemeMeta {
  name: string
  group: "light" | "dark"
  /** 后台选择器色块：底色 / 文字色 / 强调色 */
  swatch: [bg: string, ink: string, accent: string]
}

export const SITE_THEMES: Record<SiteThemeId, SiteThemeMeta> = {
  stage: { name: "展台", group: "light", swatch: ["#FFFFFF", "#1D1D1F", "#0066CC"] },
  slant: { name: "斜幅", group: "light", swatch: ["#FFFFFF", "#0A2540", "#00B2D6"] },
  notes: { name: "便签", group: "light", swatch: ["#FFFFFF", "#191918", "#D9730D"] },
  round: { name: "圆角", group: "light", swatch: ["#FFFFFF", "#222222", "#FF385C"] },
  full: { name: "整屏", group: "light", swatch: ["#FFFFFF", "#171A20", "#2F6B52"] },
  slate: { name: "暗格", group: "dark", swatch: ["#08090A", "#F7F8F8", "#5E6AD2"] },
  cmd: { name: "指令", group: "dark", swatch: ["#0B0B0D", "#ECECEC", "#FF6363"] },
  vinyl: { name: "唱片", group: "dark", swatch: ["#121212", "#FFFFFF", "#1ED760"] },
  ink: { name: "素墨", group: "dark", swatch: ["#000000", "#F0F0F0", "#F0F0F0"] },
  mesh: { name: "网格", group: "dark", swatch: ["#0A0A0A", "#EDEDED", "#0A72EF"] },
}

/** 解析后台存的 theme 值：空、旧值或被手改的非法值一律回退 classic */
export function resolveSiteTheme(raw?: string | null): SiteThemeKey {
  const value = raw?.trim() ?? ""
  return (SITE_THEME_IDS as readonly string[]).includes(value)
    ? (value as SiteThemeId)
    : "classic"
}

/** 首页模块。导航和页脚在 ProductSiteShell 里，不在这里排序。 */
export type SiteModuleId =
  | "hero"
  | "visual"
  | "stats"
  | "features"
  | "workflow"
  | "comparison"
  | "about"
  | "pricing"
  | "changelog"
  | "faq"
  | "cta"

export type HeroVariant =
  | "classic"
  | "centered"
  | "split-stats"
  | "split-image"
  | "compact-pillbar"
  | "screen"
  | "left"
  | "album"
  | "centered-serif"
  | "grid-backdrop"

export type FeaturesVariant =
  | "classic-grid"
  | "tiles-2x2"
  | "columns-4"
  | "icon-cards-2x2"
  | "square-cards-4"
  | "screens"
  | "bento"
  | "palette"
  | "shelf"
  | "serif-blocks"
  | "cells-2x2"

export type PricingVariant =
  | "none"
  | "cards-2"
  | "compare-table"
  | "sticky-card"
  | "screen-duo"
  | "tracklist"
  | "one-liner"
  | "cells-2"

export type FaqVariant =
  | "classic"
  | "accordion-center"
  | "columns-3"
  | "soft-bars"
  | "accordion-left"
  | "grid-2"
  | "cell-split"

export interface SiteLayout {
  order: SiteModuleId[]
  hero: HeroVariant
  features: FeaturesVariant
  pricing: PricingVariant
  faq: FaqVariant
}

/**
 * 每套风格的首页结构。
 * - 只有 hero / features / pricing / faq 四个模块有结构不同的变体；
 * - visual / stats / changelog / cta 结构相同，靠 data-site-theme 下的 CSS 区分长相；
 * - about（整段 description_md）只有 classic 保留，10 套新风格首页不再铺长文。
 */
export const SITE_LAYOUTS: Record<SiteThemeKey, SiteLayout> = {
  classic: { order: ["hero", "features", "workflow", "comparison", "about", "changelog", "faq", "cta"], hero: "classic", features: "classic-grid", pricing: "none", faq: "classic" },
  stage: { order: ["hero", "visual", "stats", "features", "workflow", "comparison", "pricing", "changelog", "faq", "cta"], hero: "centered", features: "tiles-2x2", pricing: "cards-2", faq: "accordion-center" },
  slant: { order: ["hero", "visual", "features", "workflow", "comparison", "pricing", "changelog", "faq", "cta"], hero: "split-stats", features: "columns-4", pricing: "compare-table", faq: "columns-3" },
  notes: { order: ["hero", "stats", "features", "workflow", "comparison", "pricing", "changelog", "faq", "cta"], hero: "split-image", features: "icon-cards-2x2", pricing: "cards-2", faq: "soft-bars" },
  round: { order: ["hero", "visual", "features", "workflow", "comparison", "pricing", "changelog", "stats", "faq"], hero: "compact-pillbar", features: "square-cards-4", pricing: "sticky-card", faq: "accordion-left" },
  full: { order: ["hero", "features", "workflow", "comparison", "pricing", "changelog", "faq"], hero: "screen", features: "screens", pricing: "screen-duo", faq: "accordion-center" },
  slate: { order: ["hero", "visual", "stats", "features", "workflow", "comparison", "pricing", "changelog", "faq", "cta"], hero: "left", features: "bento", pricing: "cards-2", faq: "grid-2" },
  cmd: { order: ["hero", "features", "stats", "visual", "workflow", "comparison", "pricing", "changelog", "faq", "cta"], hero: "centered", features: "palette", pricing: "cards-2", faq: "accordion-center" },
  vinyl: { order: ["hero", "visual", "features", "workflow", "comparison", "stats", "pricing", "changelog", "faq", "cta"], hero: "album", features: "shelf", pricing: "tracklist", faq: "accordion-left" },
  ink: { order: ["hero", "visual", "stats", "features", "workflow", "comparison", "pricing", "changelog", "faq", "cta"], hero: "centered-serif", features: "serif-blocks", pricing: "one-liner", faq: "accordion-left" },
  mesh: { order: ["hero", "visual", "stats", "features", "workflow", "comparison", "pricing", "changelog", "faq", "cta"], hero: "grid-backdrop", features: "cells-2x2", pricing: "cells-2", faq: "cell-split" },
}

/** 返回指定风格首页最多渲染的核心特性条数（`null` 表示不截断，全部展示） */
export function getThemeFeatureLimit(theme: SiteThemeKey): number | null {
  switch (theme) {
    case "classic":
      return null
    case "full":
      return 3
    case "cmd":
      return 6
    default:
      return 4
  }
}

const HEX_RE = /^#[0-9a-fA-F]{6}$/

function channel(c: number): number {
  const s = c / 255
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
}

/** WCAG 相对亮度 */
export function relativeLuminance(hex: string): number {
  const n = parseInt(hex.slice(1), 16)
  return 0.2126 * channel((n >> 16) & 255) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255)
}

/** WCAG 对比度（1 到 21） */
export function contrastRatio(a: string, b: string): number {
  const [hi, lo] = [relativeLuminance(a), relativeLuminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

/** 强调色上的按钮文字：和黑、白哪个对比度高就用哪个 */
export function getOnAccentColor(accent: string): "#000000" | "#FFFFFF" {
  if (!HEX_RE.test(accent)) return "#FFFFFF"
  return contrastRatio(accent, "#000000") >= contrastRatio(accent, "#FFFFFF") ? "#000000" : "#FFFFFF"
}

/**
 * 后台保存前的提示：覆盖色和该风格底色对比度低于 3:1 时返回提示文字，否则返回 null。
 * 只提示不拦截，避免卡住保存。
 */
export function checkAccentContrast(theme: SiteThemeKey, accent: string): string | null {
  if (theme === "classic" || !HEX_RE.test(accent)) return null
  const bg = SITE_THEMES[theme].swatch[0]
  const ratio = contrastRatio(accent, bg)
  return ratio < 3
    ? `这个颜色和「${SITE_THEMES[theme].name}」的底色对比度只有 ${ratio.toFixed(1)}:1，按钮和链接可能看不清，建议换深一点或亮一点的颜色。`
    : null
}

/** ProductSiteShell 最外层 div 的属性：风格 id + 可选强调色覆盖 */
export function getSiteThemeAttrs(theme: SiteThemeKey, accentOverride: string) {
  const style: Record<string, string> = {}
  if (HEX_RE.test(accentOverride)) {
    style["--site-accent"] = accentOverride
    style["--site-on-accent"] = getOnAccentColor(accentOverride)
  }
  return { "data-site-theme": theme, style }
}

/** 返回风格底色，用于 generateMetadata 的 themeColor */
export function getSiteThemeColor(theme: SiteThemeKey): string {
  if (theme === "classic") return "#faf9f5"
  return SITE_THEMES[theme].swatch[0]
}
