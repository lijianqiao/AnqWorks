"use client"

/**
 * 后台「独立官网」配置编辑器（产品子标签）
 *
 * 数据流说明：
 * 1. 受控接收 `siteEnabled` 与 `siteConfig`，支持开关 `<slug>.anqworks.cc` 独立官网；
 * 2. 支持直传产品专属 Logo 与 Hero 主视觉图到 Supabase Storage（`sites` 目录）；
 * 3. 支持可视化增删核心特性卡片、FAQ 问答、反馈入口与服务条款 Markdown（带一键模板）；
 * 4. 点击保存后调用父级 `onSave()` 持久化到 `products` 表并刷新缓存。
 */

import { useState } from "react"
import Link from "next/link"
import type { ProductSiteConfig } from "@/lib/types"
import {
  buildTermsTemplate,
  DEFAULT_PRODUCT_ACCENT,
  getProductSiteUrl,
} from "@/lib/product-site"
import { MarkdownView } from "@/components/content/markdown-view"

const ACCENT_SWATCHES = [
  { label: "陶土红", value: "#cc785c" },
  { label: "暖炭黑", value: "#181715" },
  { label: "靛海蓝", value: "#2563eb" },
  { label: "松石绿", value: "#0f766e" },
  { label: "琥珀棕", value: "#b45309" },
  { label: "石墨紫", value: "#6d28d9" },
]

interface ProductSiteEditorProps {
  productSlug: string
  productName: string
  siteEnabled: boolean
  siteConfig: ProductSiteConfig
  busy: boolean
  onToggleEnabled: (enabled: boolean) => void
  onChangeConfig: (cfg: ProductSiteConfig) => void
  onUploadImage: (file: File, field: "logo_url" | "hero_image_url") => void
  onSave: () => void
  onNotify: (msg: string) => void
}

export function ProductSiteEditor({
  productSlug,
  productName,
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

  const liveUrl = productSlug ? getProductSiteUrl(productSlug) : ""
  const previewPath = productSlug ? `/sites/${productSlug}` : ""

  function patch(partial: Partial<ProductSiteConfig>) {
    onChangeConfig({ ...siteConfig, ...partial })
  }

  function addFeature() {
    patch({
      features: [
        ...siteConfig.features,
        { badge: "", title: "", description: "" },
      ],
    })
  }

  function updateFeature(
    index: number,
    key: "badge" | "title" | "description",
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
                站内预览 {previewPath} ↗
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

      {/* 品牌外观：强调色、Logo 与 Hero 图 */}
      <div className="rounded-[12px] border border-[#e6dfd8] bg-white p-5 space-y-5">
        <div className="text-sm font-medium text-[#141413]">
          品牌视觉与 Hero 首屏
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="block text-xs text-[#6c6a64]">
              主题强调色（留空默认 {DEFAULT_PRODUCT_ACCENT}）
            </label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={siteConfig.accent_color || DEFAULT_PRODUCT_ACCENT}
                onChange={(e) => patch({ accent_color: e.target.value })}
                aria-label="选择主题强调色"
                className="h-9 w-10 rounded-[6px] border border-[#e6dfd8] bg-white p-0.5 cursor-pointer"
              />
              <input
                value={siteConfig.accent_color}
                onChange={(e) => patch({ accent_color: e.target.value })}
                placeholder="#cc785c"
                className="flex-1 h-9 px-3 rounded-[8px] border border-[#e6dfd8] bg-[#faf9f5] tabular-mono text-xs text-[#141413]"
              />
              {siteConfig.accent_color && (
                <button
                  type="button"
                  onClick={() => patch({ accent_color: "" })}
                  className="px-2.5 h-9 rounded-[8px] border border-[#e6dfd8] text-xs text-[#6c6a64] hover:text-[#141413]"
                >
                  重置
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

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="block text-xs text-[#6c6a64]">
              首屏角标文案（如：WINDOWS 原生磁盘清理）
            </label>
            <input
              value={siteConfig.hero_badge}
              onChange={(e) => patch({ hero_badge: e.target.value })}
              placeholder="留空自动显示产品状态"
              className="w-full h-9 px-3 rounded-[8px] border border-[#e6dfd8] bg-[#faf9f5] text-sm text-[#141413]"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs text-[#6c6a64]">
              首屏大标题（留空默认产品名：{productName || "未命名"}）
            </label>
            <input
              value={siteConfig.hero_title}
              onChange={(e) => patch({ hero_title: e.target.value })}
              placeholder="一句话定义产品价值"
              className="w-full h-9 px-3 rounded-[8px] border border-[#e6dfd8] bg-[#faf9f5] text-sm text-[#141413]"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs text-[#6c6a64]">
            首屏副标题（留空默认复用产品一句话简介）
          </label>
          <textarea
            rows={2}
            value={siteConfig.hero_subtitle}
            onChange={(e) => patch({ hero_subtitle: e.target.value })}
            placeholder="简明介绍这款软件为谁解决什么问题..."
            className="w-full rounded-[8px] border border-[#e6dfd8] bg-[#faf9f5] p-3 text-sm text-[#141413]"
          />
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs text-[#6c6a64]">
            首屏主视觉截图 URL（留空自动回退产品封面图）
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

      {/* 核心特性卡片 */}
      <div className="rounded-[12px] border border-[#e6dfd8] bg-white p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <div className="text-sm font-medium text-[#141413]">
              核心特性卡片（{siteConfig.features.length}）
            </div>
            <p className="text-xs text-[#6c6a64]">
              建议配置 3 或 6 条最能打动用户的核心能力，留空时不显示该区块。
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
            {siteConfig.features.map((feat, idx) => (
              <div
                key={idx}
                className="rounded-[10px] border border-[#e6dfd8] bg-[#faf9f5] p-3.5 space-y-2.5"
              >
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center">
                  <input
                    value={feat.badge}
                    onChange={(e) => updateFeature(idx, "badge", e.target.value)}
                    placeholder="角标（如：01 / 极速）"
                    className="sm:col-span-3 h-8 px-2.5 rounded-[7px] border border-[#e6dfd8] bg-white tabular-mono text-xs text-[#141413]"
                  />
                  <input
                    value={feat.title}
                    onChange={(e) => updateFeature(idx, "title", e.target.value)}
                    placeholder="特性标题"
                    className="sm:col-span-8 h-8 px-2.5 rounded-[7px] border border-[#e6dfd8] bg-white text-xs font-medium text-[#141413]"
                  />
                  <button
                    type="button"
                    onClick={() => removeFeature(idx)}
                    className="sm:col-span-1 text-xs text-[#a9583e] hover:underline text-right"
                  >
                    删除
                  </button>
                </div>
                <textarea
                  rows={2}
                  value={feat.description}
                  onChange={(e) =>
                    updateFeature(idx, "description", e.target.value)
                  }
                  placeholder="一两句话说明这个特性带来的实际收益..."
                  className="w-full rounded-[7px] border border-[#e6dfd8] bg-white p-2.5 text-xs text-[#3d3d3a]"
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
              提前解答授权、系统兼容、离线可用性等高频疑问。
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
                  <button
                    type="button"
                    onClick={() => removeFaq(idx)}
                    className="text-xs text-[#a9583e] hover:underline shrink-0"
                  >
                    删除
                  </button>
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

      {/* 反馈与联系 + 服务条款 */}
      <div className="rounded-[12px] border border-[#e6dfd8] bg-white p-5 space-y-5">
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
