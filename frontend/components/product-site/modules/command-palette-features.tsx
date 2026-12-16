"use client"

/**
 * 「指令 cmd」风格专属交互式命令面板特性列表
 *
 * 交互：
 * - 支持鼠标悬停与键盘上下键 / Tab 聚焦实时切换高亮行（150ms 过渡）；
 * - 零写死文案，标题、说明、徽标与版本号均来自产品真实数据。
 */

import { useState } from "react"
import type { ProductSiteFeature } from "@/lib/types"
import { getFeatureGlyph } from "@/lib/product-site"

interface CommandPaletteFeaturesProps {
  productName: string
  version: string
  promptText: string
  features: ProductSiteFeature[]
}

export function CommandPaletteFeatures({
  productName,
  version,
  promptText,
  features,
}: CommandPaletteFeaturesProps) {
  const [activeIndex, setActiveIndex] = useState(0)

  return (
    <div
      className="max-w-[740px] mx-auto rounded-site-card border border-site-line bg-site-surface shadow-[0_30px_80px_rgba(0,0,0,0.55)] overflow-hidden text-left"
      onKeyDown={(e) => {
        if (e.key === "ArrowDown") {
          e.preventDefault()
          setActiveIndex((prev) => (prev + 1) % features.length)
        } else if (e.key === "ArrowUp") {
          e.preventDefault()
          setActiveIndex((prev) => (prev - 1 + features.length) % features.length)
        }
      }}
    >
      {/* 顶部模拟指令输入框 */}
      <div className="flex items-center gap-3 px-4 sm:px-5 py-4 border-b border-site-line text-site-muted text-[15px]">
        <span
          className="h-2 w-2 rounded-full bg-site-accent shrink-0"
          aria-hidden="true"
        />
        <span className="flex-1 truncate">{promptText}</span>
        <div className="hidden sm:flex items-center gap-1 text-[11px] tabular-mono">
          <kbd className="px-1.5 py-0.5 rounded-[5px] bg-site-surface-2 border border-site-line border-b-2 text-site-muted">
            ↑
          </kbd>
          <kbd className="px-1.5 py-0.5 rounded-[5px] bg-site-surface-2 border border-site-line border-b-2 text-site-muted">
            ↓
          </kbd>
        </div>
      </div>

      {/* 列表分组 */}
      <div className="px-4 sm:px-5 pt-3 pb-1.5 text-[12px] text-site-muted">
        {productName} 核心能力
      </div>

      <div className="px-2 pb-2 space-y-0.5" role="listbox" aria-label="核心特性">
        {features.map((feat, idx) => {
          const active = idx === activeIndex
          const glyph = getFeatureGlyph(feat)
          return (
            <button
              key={`${feat.title}-${idx}`}
              type="button"
              role="option"
              aria-selected={active}
              onMouseEnter={() => setActiveIndex(idx)}
              onFocus={() => setActiveIndex(idx)}
              onClick={() => setActiveIndex(idx)}
              className={`w-full text-left flex items-center gap-3.5 px-3 py-2.5 rounded-[8px] transition-colors duration-150 ${
                active ? "bg-white/[0.07]" : "hover:bg-white/[0.04]"
              }`}
            >
              {feat.image_url ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={feat.image_url}
                  alt={feat.title}
                  className="h-9 w-9 rounded-[8px] object-cover border border-site-line shrink-0"
                />
              ) : (
                <span
                  className={`h-9 min-w-[44px] px-2 rounded-[8px] bg-site-surface-2 border border-site-line inline-flex items-center justify-center text-[11px] font-semibold tabular-mono whitespace-nowrap shrink-0 transition-colors ${
                    active ? "text-site-accent" : "text-site-ink"
                  }`}
                >
                  {glyph.slice(0, 4)}
                </span>
              )}
              <span className="flex-1 min-w-0">
                <span className="block text-[15px] font-medium text-site-ink truncate">
                  {feat.title}
                </span>
                <span className="block text-[13px] text-site-muted line-clamp-1">
                  {feat.description}
                </span>
              </span>
              {feat.badge.trim() && (
                <span className="hidden sm:inline-block text-[12px] text-site-muted whitespace-nowrap">
                  {feat.badge}
                </span>
              )}
            </button>
          )
        })}
      </div>

      {/* 底部指令提示条 */}
      <div className="flex items-center justify-between px-4 sm:px-5 py-2.5 border-t border-site-line text-[12px] text-site-muted tabular-mono">
        <span>
          {productName} {version}
        </span>
        <span className="hidden sm:inline-flex items-center gap-1.5">
          <span>切换查看</span>
          <kbd className="px-1.5 py-0.5 rounded-[4px] bg-site-surface-2 border border-site-line text-[11px]">
            ↵
          </kbd>
        </span>
      </div>
    </div>
  )
}
