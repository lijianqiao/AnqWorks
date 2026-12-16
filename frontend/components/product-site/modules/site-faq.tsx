/**
 * 独立产品官网模块 8：常见问题（SiteFaq）
 *
 * 支持 7 种变体：
 * - classic：左标题右折叠卡片；
 * - accordion-center（展台 stage / 整屏 full / 指令 cmd）：居中窄栏细线折叠；
 * - columns-3（斜幅 slant）：3 栏平铺问答；
 * - soft-bars（便签 notes）：浅灰圆角条折叠；
 * - accordion-left（圆角 round / 唱片 vinyl / 素墨 ink）：左对齐简洁折叠；
 * - grid-2（暗格 slate）：2 栏平铺问答；
 * - cell-split（网格 mesh）：左标题格 + 右折叠格（共用边线）。
 */

import type { ProductSiteConfig } from "@/lib/types"
import type { FaqVariant, SiteThemeKey } from "@/lib/site-themes"

interface SiteFaqProps {
  siteConfig: ProductSiteConfig
  theme: SiteThemeKey
  variant: FaqVariant
}

export function SiteFaq({ siteConfig, theme, variant }: SiteFaqProps) {
  const items = siteConfig.faqs
    .filter((item) => item.question.trim() && item.answer.trim())
    .slice(0, 6)
  if (items.length === 0) return null

  // ---------- 1. classic ----------
  if (variant === "classic") {
    return (
      <section className="py-16 border-b border-site-line">
        <div className="site-wrap grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-4 space-y-2">
            <h2 className="site-h2 text-site-ink">常见问题</h2>
          </div>
          <div className="lg:col-span-8 divide-y divide-site-line rounded-site-card border border-site-line bg-site-bg">
            {items.map((item, idx) => (
              <details
                key={`${item.question}-${idx}`}
                className="group p-5 sm:p-6"
                open={idx === 0}
              >
                <summary className="cursor-pointer list-none flex items-center justify-between gap-4 text-[15.5px] font-medium text-site-ink">
                  <span>{item.question}</span>
                  <span className="tabular-mono text-sm text-site-muted group-open:rotate-45 transition-transform">
                    +
                  </span>
                </summary>
                <p className="mt-3 text-[14px] leading-[1.75] text-site-muted whitespace-pre-line">
                  {item.answer}
                </p>
              </details>
            ))}
          </div>
        </div>
      </section>
    )
  }

  // ---------- 2. columns-3（斜幅 slant：三栏平铺） ----------
  if (variant === "columns-3") {
    return (
      <section id="faq" className="py-16 sm:py-24" data-reveal="">
        <div className="site-wrap space-y-10">
          <h2 className="site-h2 text-site-ink">常见问题</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {items.map((item, idx) => (
              <div key={`${item.question}-${idx}`} className="space-y-2">
                <h3 className="text-[16px] font-semibold text-site-ink">
                  {item.question}
                </h3>
                <p className="text-[14.5px] leading-[1.7] text-site-muted whitespace-pre-line">
                  {item.answer}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
    )
  }

  // ---------- 3. grid-2（暗格 slate：两栏平铺） ----------
  if (variant === "grid-2") {
    return (
      <section id="faq" className="py-16 sm:py-24" data-reveal="">
        <div className="site-wrap space-y-8">
          <h2 className="site-h2 text-site-ink">常见问题</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12">
            {items.map((item, idx) => (
              <div
                key={`${item.question}-${idx}`}
                className="py-5 border-t border-site-line space-y-2"
              >
                <h3 className="text-[16px] font-medium text-site-ink">
                  {item.question}
                </h3>
                <p className="text-[14.5px] leading-[1.7] text-site-muted whitespace-pre-line">
                  {item.answer}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
    )
  }

  // ---------- 4. soft-bars（便签 notes：浅灰圆角条） ----------
  if (variant === "soft-bars") {
    return (
      <section id="faq" className="py-16 sm:py-24" data-reveal="">
        <div className="site-wrap max-w-[760px] space-y-8">
          <h2 className="site-h2 text-site-ink text-center">常见问题</h2>
          <div className="space-y-2.5">
            {items.map((item, idx) => (
              <details
                key={`${item.question}-${idx}`}
                className="group rounded-site-card bg-site-surface px-5 py-4 sm:px-6 sm:py-5"
              >
                <summary className="cursor-pointer list-none flex items-center justify-between gap-4 text-[15.5px] font-semibold text-site-ink">
                  <span>{item.question}</span>
                  <span className="tabular-mono text-site-muted group-open:rotate-45 transition-transform">
                    +
                  </span>
                </summary>
                <p className="mt-3 text-[14.5px] leading-[1.7] text-site-muted whitespace-pre-line">
                  {item.answer}
                </p>
              </details>
            ))}
          </div>
        </div>
      </section>
    )
  }

  // ---------- 5. cell-split（网格 mesh：左标题右问答共享边线格） ----------
  if (variant === "cell-split") {
    return (
      <section
        id="faq"
        className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-site-line border-b border-site-line"
        data-reveal=""
      >
        <div className="p-7 sm:p-10">
          <h2 className="site-h2 text-site-ink">常见问题</h2>
        </div>
        <div className="p-7 sm:p-10 divide-y divide-site-line">
          {items.map((item, idx) => (
            <details
              key={`${item.question}-${idx}`}
              className="group py-4 first:pt-0 last:pb-0"
            >
              <summary className="cursor-pointer list-none flex items-center justify-between gap-4 text-[15.5px] font-medium text-site-ink">
                <span>{item.question}</span>
                <span className="tabular-mono text-site-muted group-open:rotate-45 transition-transform">
                  +
                </span>
              </summary>
              <p className="mt-2.5 text-[14.5px] leading-[1.7] text-site-muted whitespace-pre-line">
                {item.answer}
              </p>
            </details>
          ))}
        </div>
      </section>
    )
  }

  // ---------- 6. accordion-left（圆角 round / 唱片 vinyl / 素墨 ink） ----------
  if (variant === "accordion-left") {
    const inner = (
      <div className="space-y-4">
        <h2
          className={
            theme === "ink"
              ? "font-site-heading text-[28px] font-medium text-center text-site-ink mb-6"
              : "text-[22px] sm:text-[24px] font-semibold text-site-ink"
          }
        >
          常见问题
        </h2>
        <div className="divide-y divide-site-line border-t border-site-line">
          {items.map((item, idx) => (
            <details key={`${item.question}-${idx}`} className="group py-5">
              <summary className="cursor-pointer list-none flex items-center justify-between gap-4 text-[15.5px] font-semibold text-site-ink">
                <span>{item.question}</span>
                <span className="tabular-mono text-site-muted group-open:rotate-45 transition-transform">
                  +
                </span>
              </summary>
              <p className="mt-2.5 text-[14.5px] leading-[1.7] text-site-muted whitespace-pre-line">
                {item.answer}
              </p>
            </details>
          ))}
        </div>
      </div>
    )

    if (theme === "round") {
      return <div className="pt-8">{inner}</div>
    }
    if (theme === "ink") {
      return (
        <section id="faq" className="py-16 sm:py-24" data-reveal="">
          <div className="max-w-[640px] mx-auto px-5">{inner}</div>
        </section>
      )
    }
    return (
      <section id="faq" className="py-14 sm:py-20" data-reveal="">
        <div className="site-wrap">{inner}</div>
      </section>
    )
  }

  // ---------- 7. accordion-center（展台 stage / 整屏 full / 指令 cmd） ----------
  return (
    <section id="faq" className="py-16 sm:py-24" data-reveal="">
      <div className="site-wrap max-w-[740px] space-y-8">
        <h2 className="site-h2 text-site-ink text-center">常见问题</h2>
        <div className="divide-y divide-site-line border-b border-site-line">
          {items.map((item, idx) => (
            <details key={`${item.question}-${idx}`} className="group py-5">
              <summary className="cursor-pointer list-none flex items-center justify-between gap-4 text-[17px] font-semibold text-site-ink">
                <span>{item.question}</span>
                <span className="tabular-mono text-site-muted group-open:rotate-45 transition-transform">
                  +
                </span>
              </summary>
              <p className="mt-3 text-[15px] leading-[1.7] text-site-muted whitespace-pre-line">
                {item.answer}
              </p>
            </details>
          ))}
        </div>
      </div>
    </section>
  )
}
