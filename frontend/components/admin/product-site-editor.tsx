"use client"

/**
 * 后台「独立官网」配置编辑器（产品子标签）
 *
 * 数据流说明：
 * 1. 受控接收 `siteEnabled` 与 `siteConfig`，支持开关 `<slug>.anqworks.cc` 独立官网；
 * 2. 顶部提供「现有样式 + 浅色 5 套 + 深色 5 套」风格选择器，带三色色块、产品适配提示
 *    以及免保存即时预览链接（`/sites/<slug>?preview_theme=<id>`）；
 * 3. 「覆盖强调色（可选）」支持一键恢复风格默认，并使用 `checkAccentContrast` 在对比度 < 3:1 时提示；
 * 4. 支持配置主按钮、亮点数字（最多 3 组）、核心特性（含每条配图直传）、FAQ、结尾标语与服务条款。
 */

import { useState } from "react"
import Link from "next/link"
import type { ProductSiteConfig } from "@/lib/types"
import {
  buildTermsTemplate,
  getProductShortName,
  getProductSiteUrl,
} from "@/lib/product-site"
import {
  checkAccentContrast,
  getThemeFeatureLimit,
  resolveSiteTheme,
  SITE_THEME_IDS,
  SITE_THEMES,
  type SiteThemeId,
} from "@/lib/site-themes"
import { MarkdownView } from "@/components/content/markdown-view"

export type SiteImageUploadField =
  | "logo_url"
  | "hero_image_url"
  | `features.${number}.image_url`
  | `media_items.${number}.url`
  | `media_items.${number}.poster_url`

function moveArrayItem<T>(list: T[], index: number, delta: -1 | 1): T[] {
  const target = index + delta
  if (target < 0 || target >= list.length) return list
  const next = [...list]
  ;[next[index], next[target]] = [next[target], next[index]]
  return next
}

function ReorderActions({
  index,
  total,
  onMove,
  onRemove,
}: {
  index: number
  total: number
  onMove: (delta: -1 | 1) => void
  onRemove: () => void
}) {
  return (
    <div className="inline-flex items-center gap-1.5 shrink-0">
      <button
        type="button"
        disabled={index === 0}
        onClick={() => onMove(-1)}
        title="上移"
        aria-label="上移"
        className="h-7 w-7 rounded-[6px] border border-[#e6dfd8] bg-white hover:bg-[#efe9de] text-[11px] text-[#3d3d3a] disabled:opacity-35 cursor-pointer"
      >
        ↑
      </button>
      <button
        type="button"
        disabled={index === total - 1}
        onClick={() => onMove(1)}
        title="下移"
        aria-label="下移"
        className="h-7 w-7 rounded-[6px] border border-[#e6dfd8] bg-white hover:bg-[#efe9de] text-[11px] text-[#3d3d3a] disabled:opacity-35 cursor-pointer"
      >
        ↓
      </button>
      <button
        type="button"
        onClick={onRemove}
        className="px-1.5 text-xs text-[#a9583e] hover:underline cursor-pointer"
      >
        删除
      </button>
    </div>
  )
}

const ACCENT_SWATCHES = [
  { label: "陶土红", value: "#cc785c" },
  { label: "链接蓝", value: "#0066cc" },
  { label: "青蓝", value: "#00b2d6" },
  { label: "暖橙", value: "#d9730d" },
  { label: "松绿", value: "#2f6b52" },
  { label: "薰衣草", value: "#5e6ad2" },
]

const THEMES_PREFER_SCREENSHOT = new Set<SiteThemeId>(["stage", "slant", "notes"])
const THEMES_HIGHLIGHT_PRICING = new Set<SiteThemeId>(["slant", "round"])

interface ProductSiteEditorProps {
  productSlug: string
  productName: string
  productCoverUrl: string
  pricingEnabled: boolean
  siteEnabled: boolean
  siteConfig: ProductSiteConfig
  busy: boolean
  onToggleEnabled: (enabled: boolean) => void
  onChangeConfig: (cfg: ProductSiteConfig) => void
  onUploadImage: (file: File, field: SiteImageUploadField) => void
  onSave: () => void
  onNotify: (msg: string) => void
}

function CharHint({ value, max }: { value: string; max: number }) {
  const len = Array.from(value.trim()).length
  const over = len > max
  return (
    <span
      className={`tabular-mono text-[11px] ${
        over ? "text-[#b45309] font-medium" : "text-[#8e8b82]"
      }`}
    >
      {len}/{max} 字
    </span>
  )
}

export function ProductSiteEditor({
  productSlug,
  productName,
  productCoverUrl,
  pricingEnabled,
  siteEnabled,
  siteConfig,
  busy,
  onToggleEnabled,
  onChangeConfig,
  onUploadImage,
  onSave,
  onNotify,
}: ProductSiteEditorProps) {
  const [previewTerms, setPreviewTerms] = useState(false)

  const shortName = getProductShortName(productName || "本产品")
  const activeTheme = resolveSiteTheme(siteConfig.theme)
  const liveUrl = productSlug ? getProductSiteUrl(productSlug) : ""
  const previewPath = productSlug
    ? `/sites/${productSlug}${activeTheme !== "classic" ? `?preview_theme=${activeTheme}` : ""}`
    : ""
  const hasScreenshot = Boolean(
    siteConfig.media_items.some((m) => m.url.trim()) ||
      siteConfig.hero_image_url.trim() ||
      productCoverUrl.trim()
  )
  const featureLimit = getThemeFeatureLimit(activeTheme)
  const activeThemeName =
    activeTheme === "classic" ? "现有样式" : SITE_THEMES[activeTheme].name
  const contrastWarning = checkAccentContrast(
    activeTheme,
    siteConfig.accent_color
  )

  const lightThemes = SITE_THEME_IDS.filter(
    (id) => SITE_THEMES[id].group === "light"
  )
  const darkThemes = SITE_THEME_IDS.filter(
    (id) => SITE_THEMES[id].group === "dark"
  )

  function patch(partial: Partial<ProductSiteConfig>) {
    onChangeConfig({ ...siteConfig, ...partial })
  }

  function addStat() {
    if (siteConfig.stats.length >= 3) return
    patch({ stats: [...siteConfig.stats, { value: "", label: "" }] })
  }

  function updateStat(index: number, key: "value" | "label", value: string) {
    const next = siteConfig.stats.map((item, i) =>
      i === index ? { ...item, [key]: value } : item
    )
    patch({ stats: next })
  }

  function removeStat(index: number) {
    patch({ stats: siteConfig.stats.filter((_, i) => i !== index) })
  }

  function moveStat(index: number, delta: -1 | 1) {
    patch({ stats: moveArrayItem(siteConfig.stats, index, delta) })
  }

  function addMediaItem(kind: "image" | "video" = "image") {
    if (siteConfig.media_items.length >= 8) return
    patch({
      media_items: [
        ...siteConfig.media_items,
        { kind, label: "", url: "", poster_url: "", caption: "" },
      ],
    })
  }

  function updateMediaItem(
    index: number,
    key: "kind" | "label" | "url" | "poster_url" | "caption",
    value: string
  ) {
    const next = siteConfig.media_items.map((item, i) =>
      i === index
        ? {
            ...item,
            [key]: key === "kind" ? (value === "video" ? "video" : "image") : value,
          }
        : item
    )
    patch({ media_items: next })
  }

  function removeMediaItem(index: number) {
    patch({
      media_items: siteConfig.media_items.filter((_, i) => i !== index),
    })
  }

  function moveMediaItem(index: number, delta: -1 | 1) {
    patch({ media_items: moveArrayItem(siteConfig.media_items, index, delta) })
  }

  function addFeature() {
    patch({
      features: [
        ...siteConfig.features,
        { badge: "", title: "", description: "", image_url: "" },
      ],
    })
  }

  function updateFeature(
    index: number,
    key: "badge" | "title" | "description" | "image_url",
    value: string
  ) {
    const next = siteConfig.features.map((item, i) =>
      i === index ? { ...item, [key]: value } : item
    )
    patch({ features: next })
  }

  function removeFeature(index: number) {
    patch({ features: siteConfig.features.filter((_, i) => i !== index) })
  }

  function moveFeature(index: number, delta: -1 | 1) {
    patch({ features: moveArrayItem(siteConfig.features, index, delta) })
  }

  function addStep() {
    if (siteConfig.workflow_steps.length >= 4) return
    patch({
      workflow_steps: [
        ...siteConfig.workflow_steps,
        { title: "", description: "" },
      ],
    })
  }

  function updateStep(
    index: number,
    key: "title" | "description",
    value: string
  ) {
    const next = siteConfig.workflow_steps.map((item, i) =>
      i === index ? { ...item, [key]: value } : item
    )
    patch({ workflow_steps: next })
  }

  function removeStep(index: number) {
    patch({
      workflow_steps: siteConfig.workflow_steps.filter((_, i) => i !== index),
    })
  }

  function moveStep(index: number, delta: -1 | 1) {
    patch({
      workflow_steps: moveArrayItem(siteConfig.workflow_steps, index, delta),
    })
  }

  function patchComparison(
    partial: Partial<ProductSiteConfig["comparison"]>
  ) {
    patch({
      comparison: { ...siteConfig.comparison, ...partial },
    })
  }

  function addComparisonRow() {
    if (siteConfig.comparison.rows.length >= 8) return
    patchComparison({
      rows: [
        ...siteConfig.comparison.rows,
        { topic: "", baseline: "", product: "" },
      ],
    })
  }

  function updateComparisonRow(
    index: number,
    key: "topic" | "baseline" | "product",
    value: string
  ) {
    const next = siteConfig.comparison.rows.map((row, i) =>
      i === index ? { ...row, [key]: value } : row
    )
    patchComparison({ rows: next })
  }

  function removeComparisonRow(index: number) {
    patchComparison({
      rows: siteConfig.comparison.rows.filter((_, i) => i !== index),
    })
  }

  function moveComparisonRow(index: number, delta: -1 | 1) {
    patchComparison({
      rows: moveArrayItem(siteConfig.comparison.rows, index, delta),
    })
  }

  function addFaq() {
    patch({
      faqs: [...siteConfig.faqs, { question: "", answer: "" }],
    })
  }

  function updateFaq(
    index: number,
    key: "question" | "answer",
    value: string
  ) {
    const next = siteConfig.faqs.map((item, i) =>
      i === index ? { ...item, [key]: value } : item
    )
    patch({ faqs: next })
  }

  function removeFaq(index: number) {
    patch({ faqs: siteConfig.faqs.filter((_, i) => i !== index) })
  }

  function moveFaq(index: number, delta: -1 | 1) {
    patch({ faqs: moveArrayItem(siteConfig.faqs, index, delta) })
  }

  function getThemeHint(id: SiteThemeId): string | null {
    if (!hasScreenshot && THEMES_PREFER_SCREENSHOT.has(id)) {
      return "建议配截图"
    }
    if (!pricingEnabled && THEMES_HIGHLIGHT_PRICING.has(id)) {
      return "定价区不显示"
    }
    return null
  }

  function renderThemeCard(
    id: SiteThemeId | "",
    name: string,
    swatch: [string, string, string],
    hint?: string | null
  ) {
    const selected = (siteConfig.theme || "") === id
    return (
      <button
        key={id || "classic"}
        type="button"
        onClick={() => patch({ theme: id })}
        className={`text-left rounded-[10px] border p-3 transition-all cursor-pointer space-y-2 ${
          selected
            ? "border-[#141413] bg-[#f5f0e8] ring-1 ring-[#141413]"
            : "border-[#e6dfd8] bg-white hover:border-[#c8bfb5]"
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-[13px] font-medium text-[#141413] truncate">
            {name}
          </span>
          <span className="inline-flex items-center gap-1 shrink-0">
            {swatch.map((hex, i) => (
              <span
                key={i}
                className="h-3.5 w-3.5 rounded-full border border-black/15"
                style={{ backgroundColor: hex }}
              />
            ))}
          </span>
        </div>
        <div className="flex items-center justify-between gap-1 text-[11px] tabular-mono text-[#6c6a64]">
          <span>{id || "classic"}</span>
          {hint && <span className="text-[#b45309] truncate">{hint}</span>}
        </div>
      </button>
    )
  }

  return (
    <div className="space-y-6">
      {/* 总开关与地址预览栏 */}
      <div className="rounded-[12px] border border-[#e6dfd8] bg-[#f5f0e8] p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <label className="inline-flex items-center gap-2.5 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={siteEnabled}
              onChange={(e) => onToggleEnabled(e.target.checked)}
              className="h-4 w-4 accent-[#cc785c]"
            />
            <span className="text-sm font-medium text-[#141413]">
              启用产品独立子域名官网
            </span>
          </label>
          <p className="text-xs text-[#6c6a64]">
            {siteEnabled && liveUrl
              ? `已开启：外部可通过 ${liveUrl} 直接访问（需确保产品本身也已设为「公开展示」）。`
              : "开启后将为该产品激活专属首页、文档中心、更新日志、定价、隐私策略与服务条款页面。"}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {productSlug && siteEnabled && (
            <>
              <Link
                href={previewPath}
                target="_blank"
                className="px-3 py-1.5 rounded-[8px] border border-[#e6dfd8] bg-white hover:bg-[#efe9de] text-xs text-[#141413]"
              >
                预览当前风格 ↗
              </Link>
              <a
                href={liveUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1.5 rounded-[8px] bg-[#181715] hover:bg-[#2a2825] text-[#faf9f5] text-xs font-medium"
              >
                打开正式域名 ↗
              </a>
              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(liveUrl)
                    onNotify(`已复制 ${liveUrl}`)
                  } catch {
                    onNotify("复制失败，请手动复制地址")
                  }
                }}
                className="px-2.5 py-1.5 rounded-[8px] border border-[#e6dfd8] bg-white hover:bg-[#efe9de] text-xs text-[#6c6a64]"
              >
                复制域名
              </button>
            </>
          )}
        </div>
      </div>

      {/* 官网风格选择器（默认 + 浅色 5 套 + 深色 5 套） */}
      <div className="rounded-[12px] border border-[#e6dfd8] bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-sm font-medium text-[#141413]">官网风格</div>
            <p className="text-xs text-[#6c6a64]">
              切换风格会同步改变配色、字体与首页模块排布；留空使用「现有样式」，点击上方「预览当前风格」可免保存直接看效果。
            </p>
          </div>
          {productSlug && siteEnabled && (
            <Link
              href={previewPath}
              target="_blank"
              className="tabular-mono text-xs text-[#cc785c] hover:underline"
            >
              {previewPath} ↗
            </Link>
          )}
        </div>

        {/* 默认兼容样式 */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {renderThemeCard(
            "",
            "现有样式（默认）",
            ["#faf9f5", "#141413", "#cc785c"],
            null
          )}
        </div>

        {/* 浅色 5 套 */}
        <div className="space-y-2">
          <div className="text-[11px] font-medium text-[#6c6a64]">
            浅色风格（5 套）
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
            {lightThemes.map((id) =>
              renderThemeCard(
                id,
                SITE_THEMES[id].name,
                SITE_THEMES[id].swatch,
                getThemeHint(id)
              )
            )}
          </div>
        </div>

        {/* 深色 5 套 */}
        <div className="space-y-2">
          <div className="text-[11px] font-medium text-[#6c6a64]">
            深色风格（5 套）
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
            {darkThemes.map((id) =>
              renderThemeCard(
                id,
                SITE_THEMES[id].name,
                SITE_THEMES[id].swatch,
                getThemeHint(id)
              )
            )}
          </div>
        </div>
      </div>

      {/* 品牌视觉、覆盖强调色与主按钮 */}
      <div className="rounded-[12px] border border-[#e6dfd8] bg-white p-5 space-y-5">
        <div className="text-sm font-medium text-[#141413]">
          品牌外观、主按钮与 Hero 首屏
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="block text-xs text-[#6c6a64]">
              覆盖强调色（可选，留空自动使用所选风格默认色）
            </label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={
                  siteConfig.accent_color ||
                  (activeTheme === "classic"
                    ? "#cc785c"
                    : SITE_THEMES[activeTheme].swatch[2])
                }
                onChange={(e) => patch({ accent_color: e.target.value })}
                aria-label="选择覆盖强调色"
                className="h-9 w-10 rounded-[6px] border border-[#e6dfd8] bg-white p-0.5 cursor-pointer"
              />
              <input
                value={siteConfig.accent_color}
                onChange={(e) => patch({ accent_color: e.target.value })}
                placeholder="留空用风格默认"
                className="flex-1 h-9 px-3 rounded-[8px] border border-[#e6dfd8] bg-[#faf9f5] tabular-mono text-xs text-[#141413]"
              />
              {siteConfig.accent_color && (
                <button
                  type="button"
                  onClick={() => patch({ accent_color: "" })}
                  className="px-2.5 h-9 rounded-[8px] border border-[#e6dfd8] text-xs text-[#6c6a64] hover:text-[#141413] shrink-0"
                >
                  用风格默认
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {ACCENT_SWATCHES.map((sw) => (
                <button
                  key={sw.value}
                  type="button"
                  onClick={() => patch({ accent_color: sw.value })}
                  className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full border border-[#e6dfd8] bg-[#faf9f5] hover:bg-[#efe9de] text-[11px] text-[#3d3d3a]"
                >
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: sw.value }}
                  />
                  <span>{sw.label}</span>
                </button>
              ))}
            </div>
            {contrastWarning && (
              <p className="rounded-[8px] border border-[#f59e0b]/40 bg-[#fffbeb] px-3 py-2 text-[11.5px] text-[#92400e]">
                {contrastWarning}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <label className="block text-xs text-[#6c6a64]">
              产品专属 Logo URL（建议正方形 PNG/WebP，留空自动首字母徽标）
            </label>
            <div className="flex gap-2">
              <input
                value={siteConfig.logo_url}
                onChange={(e) => patch({ logo_url: e.target.value })}
                placeholder="https://..."
                className="flex-1 h-9 px-3 rounded-[8px] border border-[#e6dfd8] bg-[#faf9f5] text-xs text-[#141413]"
              />
              <label className="press-btn h-9 px-3 rounded-[8px] border border-[#e6dfd8] bg-[#f5f0e8] hover:bg-[#efe9de] text-xs text-[#141413] inline-flex items-center cursor-pointer shrink-0">
                上传 Logo
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/avif"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0]
                    if (f) onUploadImage(f, "logo_url")
                    e.target.value = ""
                  }}
                />
              </label>
            </div>
          </div>
        </div>

        {/* 主按钮自定义 */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-[#efe9de]">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs text-[#6c6a64]">
                主按钮文字（留空自动推导，如「在 Microsoft Store 获取」）
              </label>
              <CharHint value={siteConfig.primary_cta_label} max={16} />
            </div>
            <input
              value={siteConfig.primary_cta_label}
              onChange={(e) => patch({ primary_cta_label: e.target.value })}
              placeholder="例如：免费下载 / 查看在线演示"
              className="w-full h-9 px-3 rounded-[8px] border border-[#e6dfd8] bg-[#faf9f5] text-sm text-[#141413]"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs text-[#6c6a64]">
              主按钮链接（留空依次取微软商店 → 下载链接 → GitHub）
            </label>
            <input
              value={siteConfig.primary_cta_url}
              onChange={(e) => patch({ primary_cta_url: e.target.value })}
              placeholder="https://... 或 ms-windows-store://..."
              className="w-full h-9 px-3 rounded-[8px] border border-[#e6dfd8] bg-[#faf9f5] text-xs tabular-mono text-[#141413]"
            />
          </div>
        </div>

        {/* 次要下载按钮与一键安装命令条 */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-[#efe9de]">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs text-[#6c6a64]">
                次要下载按钮文字（可选，如：GitHub 直链 / 绿色便携版）
              </label>
              <CharHint value={siteConfig.secondary_cta_label} max={16} />
            </div>
            <input
              value={siteConfig.secondary_cta_label}
              onChange={(e) => patch({ secondary_cta_label: e.target.value })}
              placeholder="留空不显示次按钮"
              className="w-full h-9 px-3 rounded-[8px] border border-[#e6dfd8] bg-[#faf9f5] text-sm text-[#141413]"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs text-[#6c6a64]">
              次要下载按钮链接（https:// 或 ms-windows-store://）
            </label>
            <input
              value={siteConfig.secondary_cta_url}
              onChange={(e) => patch({ secondary_cta_url: e.target.value })}
              placeholder="https://github.com/.../releases"
              className="w-full h-9 px-3 rounded-[8px] border border-[#e6dfd8] bg-[#faf9f5] text-xs tabular-mono text-[#141413]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs text-[#6c6a64]">
                命令行安装条（可选，首页一键复制，留空不显示）
              </label>
              <CharHint value={siteConfig.install_command} max={200} />
            </div>
            <input
              value={siteConfig.install_command}
              onChange={(e) => patch({ install_command: e.target.value })}
              placeholder="例如：winget install lijianqiao.ZephBar 或 docker compose up -d"
              className="w-full h-9 px-3 rounded-[8px] border border-[#e6dfd8] bg-[#faf9f5] text-xs tabular-mono text-[#141413]"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs text-[#6c6a64]">
              安装/环境简短说明（可选，如：Windows 10/11 x64 · 无需运行时 · ~2.5 MB）
            </label>
            <input
              value={siteConfig.install_hint}
              onChange={(e) => patch({ install_hint: e.target.value })}
              placeholder="留空不显示"
              className="w-full h-9 px-3 rounded-[8px] border border-[#e6dfd8] bg-[#faf9f5] text-xs text-[#141413]"
            />
          </div>
        </div>

        {/* Hero 标题与副标题 */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-[#efe9de]">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs text-[#6c6a64]">
                首屏角标文案（如：Windows 10/11 · 基础功能免费）
              </label>
              <CharHint value={siteConfig.hero_badge} max={16} />
            </div>
            <input
              value={siteConfig.hero_badge}
              onChange={(e) => patch({ hero_badge: e.target.value })}
              placeholder="留空自动显示产品状态"
              className="w-full h-9 px-3 rounded-[8px] border border-[#e6dfd8] bg-[#faf9f5] text-sm text-[#141413]"
            />
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs text-[#6c6a64]">
                首屏大标题（写价值不写产品名，留空用：{productName || "产品名"}）
              </label>
              <CharHint value={siteConfig.hero_title} max={14} />
            </div>
            <input
              value={siteConfig.hero_title}
              onChange={(e) => patch({ hero_title: e.target.value })}
              placeholder="例如：C 盘红了，先看清是谁占的"
              className="w-full h-9 px-3 rounded-[8px] border border-[#e6dfd8] bg-[#faf9f5] text-sm text-[#141413]"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label className="text-xs text-[#6c6a64]">
              首屏副标题（留空默认复用产品一句话简介）
            </label>
            <CharHint value={siteConfig.hero_subtitle} max={50} />
          </div>
          <textarea
            rows={2}
            value={siteConfig.hero_subtitle}
            onChange={(e) => patch({ hero_subtitle: e.target.value })}
            placeholder="一句话说清为谁解决什么问题..."
            className="w-full rounded-[8px] border border-[#e6dfd8] bg-[#faf9f5] p-3 text-sm text-[#141413]"
          />
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs text-[#6c6a64]">
            首屏单张主视觉截图 URL（若下方配置了多图/视频画廊，优先展示画廊；留空回退封面图）
          </label>
          <div className="flex gap-2">
            <input
              value={siteConfig.hero_image_url}
              onChange={(e) => patch({ hero_image_url: e.target.value })}
              placeholder="https://..."
              className="flex-1 h-9 px-3 rounded-[8px] border border-[#e6dfd8] bg-[#faf9f5] text-xs text-[#141413]"
            />
            <label className="press-btn h-9 px-3 rounded-[8px] border border-[#e6dfd8] bg-[#f5f0e8] hover:bg-[#efe9de] text-xs text-[#141413] inline-flex items-center cursor-pointer shrink-0">
              上传截图
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp,image/avif"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0]
                  if (f) onUploadImage(f, "hero_image_url")
                  e.target.value = ""
                }}
              />
            </label>
          </div>
        </div>
      </div>

      {/* 多图与演示视频画廊（最多 8 项，前台支持 Tab 切换 + 点击全屏放大 + 静音循环播放） */}
      <div className="rounded-[12px] border border-[#e6dfd8] bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-sm font-medium text-[#141413]">
              多图画廊与演示视频（{siteConfig.media_items.length}/8）
            </div>
            <p className="text-xs text-[#6c6a64]">
              可上传多张界面截图（≤5 MB）或静音演示短片（.mp4 / .webm ≤15 MB）；留空时自动沿用上方单张主图。
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={siteConfig.media_items.length >= 8}
              onClick={() => addMediaItem("image")}
              className="press-btn px-3 py-1.5 rounded-[8px] border border-[#e6dfd8] bg-[#f5f0e8] hover:bg-[#efe9de] text-xs font-medium text-[#141413] disabled:opacity-40"
            >
              + 添加截图
            </button>
            <button
              type="button"
              disabled={siteConfig.media_items.length >= 8}
              onClick={() => addMediaItem("video")}
              className="press-btn px-3 py-1.5 rounded-[8px] border border-[#e6dfd8] bg-[#f5f0e8] hover:bg-[#efe9de] text-xs font-medium text-[#141413] disabled:opacity-40"
            >
              + 添加演示视频
            </button>
          </div>
        </div>

        {siteConfig.media_items.length > 0 && (
          <div className="space-y-3">
            {siteConfig.media_items.map((item, idx) => (
              <div
                key={idx}
                className="rounded-[10px] border border-[#e6dfd8] bg-[#faf9f5] p-3.5 space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 flex-1 min-w-[200px]">
                    <select
                      value={item.kind}
                      onChange={(e) =>
                        updateMediaItem(idx, "kind", e.target.value)
                      }
                      aria-label="媒体类型"
                      className="h-8 px-2 rounded-[7px] border border-[#e6dfd8] bg-white text-xs text-[#141413]"
                    >
                      <option value="image">图片</option>
                      <option value="video">视频 (mp4/webm)</option>
                    </select>
                    <input
                      value={item.label}
                      onChange={(e) =>
                        updateMediaItem(idx, "label", e.target.value)
                      }
                      placeholder="切换标签名（如：空间分析 / 10 秒演示）"
                      className="flex-1 h-8 px-2.5 rounded-[7px] border border-[#e6dfd8] bg-white text-xs font-medium text-[#141413]"
                    />
                  </div>
                  <ReorderActions
                    index={idx}
                    total={siteConfig.media_items.length}
                    onMove={(delta) => moveMediaItem(idx, delta)}
                    onRemove={() => removeMediaItem(idx)}
                  />
                </div>

                <div className="flex items-center gap-2">
                  <input
                    value={item.url}
                    onChange={(e) =>
                      updateMediaItem(idx, "url", e.target.value)
                    }
                    placeholder={
                      item.kind === "video"
                        ? "视频 URL（.mp4 / .webm）"
                        : "截图 URL（https://...）"
                    }
                    className="flex-1 h-8 px-2.5 rounded-[7px] border border-[#e6dfd8] bg-white text-xs tabular-mono text-[#141413]"
                  />
                  <label className="press-btn h-8 px-2.5 rounded-[7px] border border-[#e6dfd8] bg-[#f5f0e8] hover:bg-[#efe9de] text-[11.5px] text-[#141413] inline-flex items-center cursor-pointer shrink-0">
                    {item.kind === "video" ? "上传视频" : "上传截图"}
                    <input
                      type="file"
                      accept={
                        item.kind === "video"
                          ? "video/mp4,video/webm"
                          : "image/png,image/jpeg,image/webp,image/avif,image/gif"
                      }
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0]
                        if (f) onUploadImage(f, `media_items.${idx}.url`)
                        e.target.value = ""
                      }}
                    />
                  </label>
                </div>

                {item.kind === "video" && (
                  <div className="flex items-center gap-2">
                    <input
                      value={item.poster_url}
                      onChange={(e) =>
                        updateMediaItem(idx, "poster_url", e.target.value)
                      }
                      placeholder="视频封面图 URL（可选，视频加载前显示）"
                      className="flex-1 h-8 px-2.5 rounded-[7px] border border-[#e6dfd8] bg-white text-xs text-[#141413]"
                    />
                    <label className="press-btn h-8 px-2.5 rounded-[7px] border border-[#e6dfd8] bg-[#f5f0e8] hover:bg-[#efe9de] text-[11.5px] text-[#141413] inline-flex items-center cursor-pointer shrink-0">
                      上传封面
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/avif"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0]
                          if (f) onUploadImage(f, `media_items.${idx}.poster_url`)
                          e.target.value = ""
                        }}
                      />
                    </label>
                  </div>
                )}

                <input
                  value={item.caption}
                  onChange={(e) =>
                    updateMediaItem(idx, "caption", e.target.value)
                  }
                  placeholder="可选一句话图注（展示在画面下方）"
                  className="w-full h-8 px-2.5 rounded-[7px] border border-[#e6dfd8] bg-white text-xs text-[#3d3d3a]"
                />
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 亮点数字（最多 3 组） */}
      <div className="rounded-[12px] border border-[#e6dfd8] bg-white p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <div className="text-sm font-medium text-[#141413]">
              亮点数字（{siteConfig.stats.length}/3）
            </div>
            <p className="text-xs text-[#6c6a64]">
              最多 3 组「关键数字 + 一句事实」，如「7 天 / 删错的聊天文件能找回」；留空整块不显示。
            </p>
          </div>
          <button
            type="button"
            disabled={siteConfig.stats.length >= 3}
            onClick={addStat}
            className="press-btn px-3 py-1.5 rounded-[8px] border border-[#e6dfd8] bg-[#f5f0e8] hover:bg-[#efe9de] text-xs font-medium text-[#141413] disabled:opacity-40"
          >
            + 添加数字
          </button>
        </div>

        {siteConfig.stats.length > 0 && (
          <div className="space-y-2.5">
            {siteConfig.stats.map((st, idx) => (
              <div
                key={idx}
                className="flex flex-col sm:flex-row gap-2.5 sm:items-center rounded-[10px] border border-[#e6dfd8] bg-[#faf9f5] p-3"
              >
                <input
                  value={st.value}
                  onChange={(e) => updateStat(idx, "value", e.target.value)}
                  placeholder="数字（≤6 字，如 7 天）"
                  className="sm:w-36 h-8 px-2.5 rounded-[7px] border border-[#e6dfd8] bg-white tabular-mono text-xs font-medium text-[#141413]"
                />
                <input
                  value={st.label}
                  onChange={(e) => updateStat(idx, "label", e.target.value)}
                  placeholder="说明（≤16 字，如 删错的聊天文件能找回）"
                  className="flex-1 h-8 px-2.5 rounded-[7px] border border-[#e6dfd8] bg-white text-xs text-[#141413]"
                />
                <ReorderActions
                  index={idx}
                  total={siteConfig.stats.length}
                  onMove={(delta) => moveStat(idx, delta)}
                  onRemove={() => removeStat(idx)}
                />
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 核心特性卡片（含风格条数提示、排序与局部配图） */}
      <div className="rounded-[12px] border border-[#e6dfd8] bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-medium text-[#141413]">
                核心特性卡片（{siteConfig.features.length}）
              </span>
              <span className="tabular-mono text-[11px] px-2 py-0.5 rounded-full bg-[#f5f0e8] border border-[#e6dfd8] text-[#6c6a64]">
                {featureLimit === null
                  ? `当前风格「${activeThemeName}」展示全部`
                  : `当前风格「${activeThemeName}」首页展示前 ${featureLimit} 条`}
              </span>
            </div>
            <p className="text-xs text-[#6c6a64]">
              可用右侧 ↑/↓ 调整顺序；未上传配图时自动用角标或标题首字展示大字。
            </p>
          </div>
          <button
            type="button"
            onClick={addFeature}
            className="press-btn px-3 py-1.5 rounded-[8px] border border-[#e6dfd8] bg-[#f5f0e8] hover:bg-[#efe9de] text-xs font-medium text-[#141413]"
          >
            + 添加特性
          </button>
        </div>

        {siteConfig.features.length > 0 && (
          <div className="space-y-3">
            {siteConfig.features.map((feat, idx) => {
              const hiddenInCurrentTheme =
                featureLimit !== null && idx >= featureLimit
              return (
                <div
                  key={idx}
                  className={`rounded-[10px] border p-3.5 space-y-2.5 ${
                    hiddenInCurrentTheme
                      ? "border-dashed border-[#d8cfc5] bg-[#faf9f5]/60 opacity-75"
                      : "border-[#e6dfd8] bg-[#faf9f5]"
                  }`}
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      value={feat.badge}
                      onChange={(e) =>
                        updateFeature(idx, "badge", e.target.value)
                      }
                      placeholder="短标签（如：空间 / 隔离区）"
                      className="w-32 sm:w-40 h-8 px-2.5 rounded-[7px] border border-[#e6dfd8] bg-white tabular-mono text-xs text-[#141413]"
                    />
                    <div className="flex-1 min-w-[180px] flex items-center gap-2">
                      <input
                        value={feat.title}
                        onChange={(e) =>
                          updateFeature(idx, "title", e.target.value)
                        }
                        placeholder="特性标题（建议 ≤20 字）"
                        className="flex-1 h-8 px-2.5 rounded-[7px] border border-[#e6dfd8] bg-white text-xs font-medium text-[#141413]"
                      />
                      <CharHint value={feat.title} max={20} />
                    </div>
                    <ReorderActions
                      index={idx}
                      total={siteConfig.features.length}
                      onMove={(delta) => moveFeature(idx, delta)}
                      onRemove={() => removeFeature(idx)}
                    />
                  </div>
                  {hiddenInCurrentTheme && (
                    <div className="text-[11px] text-[#b45309]">
                      当前风格「{activeThemeName}」首页仅展示前 {featureLimit}{" "}
                      条，此项已保留数据但暂不显示（可点击 ↑ 上移）。
                    </div>
                  )}
                  <textarea
                    rows={2}
                    value={feat.description}
                    onChange={(e) =>
                      updateFeature(idx, "description", e.target.value)
                    }
                    placeholder="一两句话说明这个特性带来的实际收益..."
                    className="w-full rounded-[7px] border border-[#e6dfd8] bg-white p-2.5 text-xs text-[#3d3d3a]"
                  />
                  <div className="flex items-center gap-2">
                    <input
                      value={feat.image_url}
                      onChange={(e) =>
                        updateFeature(idx, "image_url", e.target.value)
                      }
                      placeholder="特性局部配图 URL（可选，建议 4:3，留空自动展示大字）"
                      className="flex-1 h-8 px-2.5 rounded-[7px] border border-[#e6dfd8] bg-white text-xs text-[#141413]"
                    />
                    <label className="press-btn h-8 px-2.5 rounded-[7px] border border-[#e6dfd8] bg-[#f5f0e8] hover:bg-[#efe9de] text-[11.5px] text-[#141413] inline-flex items-center cursor-pointer shrink-0">
                      上传配图
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/avif"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0]
                          if (f) onUploadImage(f, `features.${idx}.image_url`)
                          e.target.value = ""
                        }}
                      />
                    </label>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* 工作原理 / 使用流程（可选，最多 4 步） */}
      <div className="rounded-[12px] border border-[#e6dfd8] bg-white p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <div className="text-sm font-medium text-[#141413]">
              工作原理 / 使用流程（{siteConfig.workflow_steps.length}/4）
            </div>
            <p className="text-xs text-[#6c6a64]">
              可选 2–4 步上手流程（如：扫描 → 预览确认 → 安全隔离）；留空则首页自动隐藏。
            </p>
          </div>
          <button
            type="button"
            disabled={siteConfig.workflow_steps.length >= 4}
            onClick={addStep}
            className="press-btn px-3 py-1.5 rounded-[8px] border border-[#e6dfd8] bg-[#f5f0e8] hover:bg-[#efe9de] text-xs font-medium text-[#141413] disabled:opacity-40"
          >
            + 添加步骤
          </button>
        </div>

        {siteConfig.workflow_steps.length > 0 && (
          <div className="space-y-2.5">
            {siteConfig.workflow_steps.map((step, idx) => (
              <div
                key={idx}
                className="rounded-[10px] border border-[#e6dfd8] bg-[#faf9f5] p-3.5 space-y-2"
              >
                <div className="flex items-center gap-2">
                  <span className="tabular-mono text-[11px] font-semibold text-[#cc785c] shrink-0">
                    0{idx + 1}
                  </span>
                  <input
                    value={step.title}
                    onChange={(e) => updateStep(idx, "title", e.target.value)}
                    placeholder="步骤标题（如：全盘扫描定位占用）"
                    className="flex-1 h-8 px-2.5 rounded-[7px] border border-[#e6dfd8] bg-white text-xs font-medium text-[#141413]"
                  />
                  <ReorderActions
                    index={idx}
                    total={siteConfig.workflow_steps.length}
                    onMove={(delta) => moveStep(idx, delta)}
                    onRemove={() => removeStep(idx)}
                  />
                </div>
                <textarea
                  rows={2}
                  value={step.description}
                  onChange={(e) =>
                    updateStep(idx, "description", e.target.value)
                  }
                  placeholder="一句话说明这一步发生了什么..."
                  className="w-full rounded-[7px] border border-[#e6dfd8] bg-white p-2.5 text-xs text-[#3d3d3a]"
                />
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 方案对比（可选，最多 8 行） */}
      <div className="rounded-[12px] border border-[#e6dfd8] bg-white p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <div className="text-sm font-medium text-[#141413]">
              方案对比（{siteConfig.comparison.rows.length}/8）
            </div>
            <p className="text-xs text-[#6c6a64]">
              可选「传统方式 vs {shortName}」简洁对照表；未添加对比行时首页自动隐藏。
            </p>
          </div>
          <button
            type="button"
            disabled={siteConfig.comparison.rows.length >= 8}
            onClick={addComparisonRow}
            className="press-btn px-3 py-1.5 rounded-[8px] border border-[#e6dfd8] bg-[#f5f0e8] hover:bg-[#efe9de] text-xs font-medium text-[#141413] disabled:opacity-40"
          >
            + 添加对比行
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <input
            value={siteConfig.comparison.title}
            onChange={(e) => patchComparison({ title: e.target.value })}
            placeholder={`模块标题（默认：为什么选择 ${shortName}）`}
            className="h-8 px-2.5 rounded-[7px] border border-[#e6dfd8] bg-[#faf9f5] text-xs text-[#141413]"
          />
          <input
            value={siteConfig.comparison.baseline_label}
            onChange={(e) =>
              patchComparison({ baseline_label: e.target.value })
            }
            placeholder="对照组列名（默认：传统方式）"
            className="h-8 px-2.5 rounded-[7px] border border-[#e6dfd8] bg-[#faf9f5] text-xs text-[#141413]"
          />
          <input
            value={siteConfig.comparison.product_label}
            onChange={(e) => patchComparison({ product_label: e.target.value })}
            placeholder={`本产品列名（默认：${shortName}）`}
            className="h-8 px-2.5 rounded-[7px] border border-[#e6dfd8] bg-[#faf9f5] text-xs text-[#141413]"
          />
        </div>

        {siteConfig.comparison.rows.length > 0 && (
          <div className="space-y-2.5">
            {siteConfig.comparison.rows.map((row, idx) => (
              <div
                key={idx}
                className="flex flex-col lg:flex-row gap-2 lg:items-center rounded-[10px] border border-[#e6dfd8] bg-[#faf9f5] p-3"
              >
                <input
                  value={row.topic}
                  onChange={(e) =>
                    updateComparisonRow(idx, "topic", e.target.value)
                  }
                  placeholder="维度（如：内存占用）"
                  className="lg:w-36 h-8 px-2.5 rounded-[7px] border border-[#e6dfd8] bg-white text-xs font-medium text-[#141413]"
                />
                <input
                  value={row.baseline}
                  onChange={(e) =>
                    updateComparisonRow(idx, "baseline", e.target.value)
                  }
                  placeholder="传统方式（如：600+ MB Electron）"
                  className="flex-1 h-8 px-2.5 rounded-[7px] border border-[#e6dfd8] bg-white text-xs text-[#6c6a64]"
                />
                <input
                  value={row.product}
                  onChange={(e) =>
                    updateComparisonRow(idx, "product", e.target.value)
                  }
                  placeholder={`${shortName}（如：≤ 17 MB Rust 原生）`}
                  className="flex-1 h-8 px-2.5 rounded-[7px] border border-[#e6dfd8] bg-white text-xs font-medium text-[#141413]"
                />
                <ReorderActions
                  index={idx}
                  total={siteConfig.comparison.rows.length}
                  onMove={(delta) => moveComparisonRow(idx, delta)}
                  onRemove={() => removeComparisonRow(idx)}
                />
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 常见问题 FAQ */}
      <div className="rounded-[12px] border border-[#e6dfd8] bg-white p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <div className="text-sm font-medium text-[#141413]">
              常见问题 FAQ（{siteConfig.faqs.length}）
            </div>
            <p className="text-xs text-[#6c6a64]">
              提前解答授权、系统兼容、离线可用性等高频疑问（首页最多展示前 6 条，同时自动生成搜索结构化数据）。
            </p>
          </div>
          <button
            type="button"
            onClick={addFaq}
            className="press-btn px-3 py-1.5 rounded-[8px] border border-[#e6dfd8] bg-[#f5f0e8] hover:bg-[#efe9de] text-xs font-medium text-[#141413]"
          >
            + 添加问答
          </button>
        </div>

        {siteConfig.faqs.length > 0 && (
          <div className="space-y-3">
            {siteConfig.faqs.map((faq, idx) => (
              <div
                key={idx}
                className="rounded-[10px] border border-[#e6dfd8] bg-[#faf9f5] p-3.5 space-y-2"
              >
                <div className="flex items-center gap-2">
                  <input
                    value={faq.question}
                    onChange={(e) => updateFaq(idx, "question", e.target.value)}
                    placeholder="问题，例如：是否支持离线使用？"
                    className="flex-1 h-8 px-2.5 rounded-[7px] border border-[#e6dfd8] bg-white text-xs font-medium text-[#141413]"
                  />
                  <ReorderActions
                    index={idx}
                    total={siteConfig.faqs.length}
                    onMove={(delta) => moveFaq(idx, delta)}
                    onRemove={() => removeFaq(idx)}
                  />
                </div>
                <textarea
                  rows={2}
                  value={faq.answer}
                  onChange={(e) => updateFaq(idx, "answer", e.target.value)}
                  placeholder="简明准确的回答..."
                  className="w-full rounded-[7px] border border-[#e6dfd8] bg-white p-2.5 text-xs text-[#3d3d3a]"
                />
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 结尾标语、反馈与联系 + 服务条款 */}
      <div className="rounded-[12px] border border-[#e6dfd8] bg-white p-5 space-y-5">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label className="text-xs text-[#6c6a64]">
              结尾行动标语（留空默认「开始使用 {shortName}」）
            </label>
            <CharHint value={siteConfig.cta_title} max={20} />
          </div>
          <input
            value={siteConfig.cta_title}
            onChange={(e) => patch({ cta_title: e.target.value })}
            placeholder={`例如：把空间安全地要回来`}
            className="w-full h-9 px-3 rounded-[8px] border border-[#e6dfd8] bg-[#faf9f5] text-sm text-[#141413]"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="block text-xs text-[#6c6a64]">
              问题反馈链接（留空自动回退 GitHub Issues）
            </label>
            <input
              value={siteConfig.feedback_url}
              onChange={(e) => patch({ feedback_url: e.target.value })}
              placeholder="https://github.com/.../issues"
              className="w-full h-9 px-3 rounded-[8px] border border-[#e6dfd8] bg-[#faf9f5] text-xs text-[#141413]"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs text-[#6c6a64]">
              支持联系邮箱（选填，展示在产品页脚）
            </label>
            <input
              value={siteConfig.contact_email}
              onChange={(e) => patch({ contact_email: e.target.value })}
              placeholder="support@anqworks.cc"
              className="w-full h-9 px-3 rounded-[8px] border border-[#e6dfd8] bg-[#faf9f5] text-xs text-[#141413]"
            />
          </div>
        </div>

        <div className="space-y-2.5 pt-2 border-t border-[#efe9de]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-sm font-medium text-[#141413]">
                服务条款（可选，Markdown）
              </div>
              <p className="text-xs text-[#6c6a64]">
                填写后自动在产品官网 `/terms` 开放并在页脚露出入口。
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  patch({ terms_md: buildTermsTemplate(productName) })
                }
                className="px-2.5 py-1 rounded-[7px] border border-[#e6dfd8] bg-[#f5f0e8] hover:bg-[#efe9de] text-xs text-[#141413]"
              >
                填充标准模板
              </button>
              <button
                type="button"
                onClick={() => setPreviewTerms((v) => !v)}
                className="px-2.5 py-1 rounded-[7px] border border-[#e6dfd8] bg-white text-xs text-[#141413]"
              >
                {previewTerms ? "返回编辑" : "预览 MD"}
              </button>
            </div>
          </div>

          {previewTerms ? (
            <div className="rounded-[10px] border border-[#e6dfd8] bg-[#faf9f5] p-5 min-h-[200px]">
              <MarkdownView
                content={siteConfig.terms_md || "尚未填写服务条款内容。"}
              />
            </div>
          ) : (
            <textarea
              rows={8}
              value={siteConfig.terms_md}
              onChange={(e) => patch({ terms_md: e.target.value })}
              placeholder="使用 Markdown 编写该产品的服务条款（选填）..."
              className="w-full rounded-[8px] border border-[#e6dfd8] bg-[#faf9f5] p-3 tabular-mono text-xs leading-relaxed text-[#141413]"
            />
          )}
        </div>
      </div>

      {/* 底部保存栏 */}
      <div className="flex items-center justify-end gap-3 pt-2">
        <button
          type="button"
          disabled={busy}
          onClick={onSave}
          className="press-btn h-10 px-6 rounded-[8px] bg-[#cc785c] hover:bg-[#a9583e] text-white text-sm font-medium disabled:opacity-50"
        >
          {busy ? "保存中..." : "保存独立官网配置"}
        </button>
      </div>
    </div>
  )
}
