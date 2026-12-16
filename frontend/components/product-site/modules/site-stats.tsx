/**
 * 独立产品官网模块 3：亮点数字（SiteStats）
 *
 * - 渲染最多 3 组 `{ value, label }`；全部为空时返回 `null`，不留白；
 * - 样式随 `theme` 自动切换（展台居中排、暗格细线横条、便签浅灰卡、指令/唱片暗卡、素墨居中行、网格共用边线格）。
 */

import type { ProductSiteConfig } from "@/lib/types"
import type { SiteThemeKey } from "@/lib/site-themes"

interface SiteStatsProps {
  siteConfig: ProductSiteConfig
  theme: SiteThemeKey
}

export function SiteStats({ siteConfig, theme }: SiteStatsProps) {
  const items = siteConfig.stats
    .slice(0, 3)
    .filter((s) => s.value.trim() || s.label.trim())
  if (items.length === 0) return null

  const colClass =
    items.length === 1
      ? "grid-cols-1"
      : items.length === 2
        ? "grid-cols-1 sm:grid-cols-2"
        : "grid-cols-1 sm:grid-cols-3"

  if (theme === "mesh") {
    return (
      <section
        className={`relative grid ${colClass} divide-y sm:divide-y-0 sm:divide-x divide-site-line border-b border-site-line`}
        data-reveal=""
      >
        {items.map((st, idx) => (
          <div key={idx} className="p-7 sm:p-10">
            <div className="text-[32px] sm:text-[36px] font-semibold tracking-[-0.03em] text-site-ink">
              {st.value}
            </div>
            <div className="mt-1 text-[14px] text-site-muted">{st.label}</div>
          </div>
        ))}
        <span
          aria-hidden="true"
          className="hidden sm:block pointer-events-none select-none absolute -left-[7px] -bottom-[10px] text-site-muted/50 text-[15px] leading-none"
        >
          +
        </span>
        <span
          aria-hidden="true"
          className="hidden sm:block pointer-events-none select-none absolute -right-[7px] -bottom-[10px] text-site-muted/50 text-[15px] leading-none"
        >
          +
        </span>
      </section>
    )
  }

  if (theme === "ink") {
    return (
      <section className="py-12" data-reveal="">
        <div className="max-w-[640px] mx-auto px-5 flex flex-wrap items-center justify-center gap-x-8 gap-y-2 text-[14px] text-site-muted">
          {items.map((st, idx) => (
            <span key={idx}>
              <strong className="font-medium text-site-ink mr-1.5">
                {st.value}
              </strong>
              {st.label}
            </span>
          ))}
        </div>
      </section>
    )
  }

  if (theme === "slate") {
    return (
      <section className="pt-10" data-reveal="">
        <div className="site-wrap">
          <div
            className={`grid ${colClass} divide-y sm:divide-y-0 sm:divide-x divide-site-line border-y border-site-line`}
          >
            {items.map((st, idx) => (
              <div
                key={idx}
                className="py-5 sm:py-6 sm:px-6 first:sm:pl-0 flex items-baseline gap-3"
              >
                <strong className="text-[24px] font-semibold tracking-[-0.02em] text-site-ink shrink-0">
                  {st.value}
                </strong>
                <span className="text-[14px] text-site-muted">{st.label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>
    )
  }

  if (theme === "notes") {
    return (
      <section className="py-4" data-reveal="">
        <div className="site-wrap">
          <div className={`grid ${colClass} gap-3`}>
            {items.map((st, idx) => (
              <div
                key={idx}
                className="rounded-site-card bg-site-surface px-5 py-5 flex items-baseline gap-3"
              >
                <strong className="text-[26px] font-semibold tracking-[-0.02em] text-site-ink shrink-0">
                  {st.value}
                </strong>
                <span className="text-[14px] text-site-muted">{st.label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>
    )
  }

  if (theme === "cmd" || theme === "vinyl") {
    return (
      <section className="py-12 sm:py-16" data-reveal="">
        <div className="site-wrap">
          <div className={`grid ${colClass} gap-3 sm:gap-5`}>
            {items.map((st, idx) => (
              <div
                key={idx}
                className={`rounded-site-card p-6 ${
                  theme === "cmd"
                    ? "border border-site-line bg-site-surface"
                    : "bg-site-surface-2"
                }`}
              >
                <div className="text-[32px] font-semibold tracking-[-0.02em] text-site-ink">
                  {st.value}
                </div>
                <div className="mt-1 text-[14px] text-site-muted">
                  {st.label}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    )
  }

  if (theme === "round") {
    return (
      <div
        className={`grid ${colClass} divide-y sm:divide-y-0 sm:divide-x divide-site-line pb-8 border-b border-site-line`}
        data-reveal=""
      >
        {items.map((st, idx) => (
          <div key={idx} className="py-3 sm:py-0 sm:px-4 text-center">
            <div className="text-[28px] font-bold text-site-ink">{st.value}</div>
            <div className="mt-0.5 text-[13px] text-site-muted">{st.label}</div>
          </div>
        ))}
      </div>
    )
  }

  // stage 默认居中排
  return (
    <section className="py-14 sm:py-20" data-reveal="">
      <div className="site-wrap">
        <div className={`grid ${colClass} gap-6 text-center`}>
          {items.map((st, idx) => (
            <div key={idx}>
              <div className="text-[36px] sm:text-[42px] font-semibold tracking-[-0.02em] leading-tight text-site-ink">
                {st.value}
              </div>
              <div className="mt-1.5 text-[14px] text-site-muted">
                {st.label}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
