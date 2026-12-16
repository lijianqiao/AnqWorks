/**
 * 独立产品官网模块 9：结尾行动区（SiteClosing）
 *
 * - 标题优先取 `site_config.cta_title`，空时回退「开始使用 {产品短名}」；
 * - 主按钮由 `resolvePrimaryCta()` 统一推导；无主按钮时不留空按钮位，仅保留标语或定价链接。
 */

import Link from "next/link"
import type { ProductDetail, ProductSiteConfig } from "@/lib/types"
import type { SiteThemeKey } from "@/lib/site-themes"
import {
  getProductShortName,
  getSiteLink,
  resolvePrimaryCta,
} from "@/lib/product-site"
import { MicrosoftStoreIcon } from "@/components/ui/microsoft-store-icon"

interface SiteClosingProps {
  product: ProductDetail
  siteConfig: ProductSiteConfig
  theme: SiteThemeKey
  basePath: string
  previewQuery: string
}

export function SiteClosing({
  product,
  siteConfig,
  theme,
  basePath,
  previewQuery,
}: SiteClosingProps) {
  const shortName = getProductShortName(product.name)
  const heading = siteConfig.cta_title || `开始使用 ${shortName}`
  const primaryCta = resolvePrimaryCta(product, siteConfig, shortName)
  const pricingHref = `${getSiteLink(basePath, "/pricing")}${previewQuery}`
  const githubUrl = product.github_repo
    ? `https://github.com/${product.github_repo}`
    : ""
  const feedbackUrl =
    siteConfig.feedback_url || (githubUrl ? `${githubUrl}/issues` : "")

  // 1. slant：底部海军蓝斜切区
  if (theme === "slant") {
    return (
      <section className="slant-bot pt-28 sm:pt-36 pb-20 mt-12" data-reveal="">
        <div className="site-wrap space-y-6">
          <h2 className="font-site-heading text-[30px] sm:text-[44px] font-light tracking-[-0.02em] text-white max-w-2xl">
            {heading}
          </h2>
          {(primaryCta || product.pricing_enabled) && (
            <div className="flex flex-wrap items-center gap-4">
              {primaryCta && (
                <a
                  href={primaryCta.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="press-btn min-h-[44px] px-6 rounded-site-button bg-site-accent text-site-on-accent inline-flex items-center gap-2 text-[15px] font-semibold hover:brightness-95"
                >
                  {primaryCta.isStore && <MicrosoftStoreIcon size={16} />}
                  <span>{primaryCta.label}</span>
                  <span aria-hidden="true">→</span>
                </a>
              )}
              {product.pricing_enabled && (
                <Link
                  href={pricingHref}
                  className="min-h-[44px] inline-flex items-center text-[15px] font-semibold text-white hover:opacity-85"
                >
                  查看定价 →
                </Link>
              )}
            </div>
          )}
        </div>
      </section>
    )
  }

  // 2. mesh：共用边线结尾格
  if (theme === "mesh") {
    return (
      <section
        className="relative p-7 sm:p-10 flex flex-wrap items-center justify-between gap-6"
        data-reveal=""
      >
        <h2 className="site-h2 text-site-ink">{heading}</h2>
        {(primaryCta || product.pricing_enabled) && (
          <div className="flex flex-wrap items-center gap-3">
            {primaryCta && (
              <a
                href={primaryCta.href}
                target="_blank"
                rel="noopener noreferrer"
                className="press-btn min-h-[44px] px-5 rounded-site-button bg-site-ink text-site-bg inline-flex items-center gap-2 text-[14px] font-medium hover:brightness-90"
              >
                {primaryCta.isStore && <MicrosoftStoreIcon size={15} />}
                <span>{primaryCta.label}</span>
              </a>
            )}
            {product.pricing_enabled && (
              <Link
                href={pricingHref}
                className="press-btn min-h-[44px] px-5 rounded-site-button border border-site-line text-site-ink hover:bg-site-surface inline-flex items-center text-[14px] font-medium"
              >
                查看定价
              </Link>
            )}
          </div>
        )}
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

  // 3. notes：柔和浅灰大卡片
  if (theme === "notes") {
    return (
      <section className="py-12 sm:py-16" data-reveal="">
        <div className="site-wrap">
          <div className="rounded-[16px] bg-site-surface px-6 py-14 sm:py-16 text-center space-y-6">
            <h2 className="site-h2 text-site-ink max-w-xl mx-auto">
              {heading}
            </h2>
            {(primaryCta || product.pricing_enabled) && (
              <div className="flex flex-wrap items-center justify-center gap-3">
                {primaryCta && (
                  <a
                    href={primaryCta.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="press-btn min-h-[44px] px-6 rounded-site-button bg-site-accent text-site-on-accent inline-flex items-center gap-2 text-[15px] font-medium hover:brightness-95"
                  >
                    {primaryCta.isStore && <MicrosoftStoreIcon size={16} />}
                    <span>{primaryCta.label}</span>
                  </a>
                )}
                {product.pricing_enabled && (
                  <Link
                    href={pricingHref}
                    className="press-btn min-h-[44px] px-6 rounded-site-button border border-site-line bg-site-bg text-site-ink inline-flex items-center text-[15px] font-medium"
                  >
                    查看定价
                  </Link>
                )}
              </div>
            )}
          </div>
        </div>
      </section>
    )
  }

  // 4. vinyl：横向高对比卡片
  if (theme === "vinyl") {
    return (
      <section className="py-12 sm:py-16" data-reveal="">
        <div className="site-wrap">
          <div className="rounded-site-card bg-site-surface-2 p-7 sm:p-9 flex flex-wrap items-center justify-between gap-6">
            <h2 className="text-[26px] sm:text-[30px] font-bold text-site-ink">
              {heading}
            </h2>
            {(primaryCta || product.pricing_enabled) && (
              <div className="flex flex-wrap items-center gap-3">
                {primaryCta && (
                  <a
                    href={primaryCta.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="press-btn min-h-[46px] px-7 rounded-site-button bg-site-accent text-site-on-accent inline-flex items-center gap-2 text-[15px] font-bold hover:brightness-110"
                  >
                    {primaryCta.isStore && <MicrosoftStoreIcon size={16} />}
                    <span>{primaryCta.label}</span>
                  </a>
                )}
                {product.pricing_enabled && (
                  <Link
                    href={pricingHref}
                    className="press-btn min-h-[46px] px-6 rounded-site-button border border-site-muted/60 text-site-ink inline-flex items-center text-[15px] font-bold"
                  >
                    查看定价
                  </Link>
                )}
              </div>
            )}
          </div>
        </div>
      </section>
    )
  }

  // 5. slate：左对齐大标题
  if (theme === "slate") {
    return (
      <section className="py-20 sm:py-28" data-reveal="">
        <div className="site-wrap space-y-6">
          <h2 className="site-h2 text-site-ink max-w-2xl">{heading}</h2>
          {(primaryCta || product.pricing_enabled) && (
            <div className="flex flex-wrap items-center gap-4">
              {primaryCta && (
                <a
                  href={primaryCta.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="press-btn min-h-[44px] px-6 rounded-site-button bg-site-accent text-site-on-accent inline-flex items-center gap-2 text-[14px] font-medium hover:brightness-110"
                >
                  {primaryCta.isStore && <MicrosoftStoreIcon size={15} />}
                  <span>{primaryCta.label}</span>
                </a>
              )}
              {product.pricing_enabled && (
                <Link
                  href={pricingHref}
                  className="min-h-[44px] inline-flex items-center text-[14px] font-medium text-site-ink hover:opacity-80"
                >
                  查看定价 →
                </Link>
              )}
            </div>
          )}
        </div>
      </section>
    )
  }

  // 6. classic：保留原有圆角面板
  if (theme === "classic") {
    return (
      <section className="py-16">
        <div className="site-wrap">
          <div className="rounded-[18px] border border-site-line bg-site-surface px-7 py-10 sm:px-10 sm:py-12 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2 max-w-xl">
              <h2 className="site-h2 text-site-ink">{heading}</h2>
              {product.latest_version && (
                <p className="text-[14.5px] text-site-muted">
                  当前最新版本 {product.latest_version}
                </p>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              {primaryCta && (
                <a
                  href={primaryCta.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="press-btn min-h-[44px] px-5 rounded-site-button bg-site-accent text-site-on-accent inline-flex items-center gap-2 text-[14px] font-medium hover:brightness-95"
                >
                  {primaryCta.isStore && <MicrosoftStoreIcon size={15} />}
                  <span>{primaryCta.label}</span>
                </a>
              )}
              {feedbackUrl && (
                <a
                  href={feedbackUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="press-btn min-h-[44px] px-4 rounded-site-button border border-site-line bg-site-bg hover:bg-site-surface-2 text-site-ink inline-flex items-center text-[13.5px]"
                >
                  问题反馈 ↗
                </a>
              )}
            </div>
          </div>
        </div>
      </section>
    )
  }

  // 7. stage / cmd / ink / full：居中大气收尾
  return (
    <section className="py-20 sm:py-28 text-center" data-reveal="">
      <div className="site-wrap max-w-2xl space-y-7">
        <h2 className="site-h2 text-site-ink">{heading}</h2>
        {(primaryCta || product.pricing_enabled) && (
          <div className="flex flex-wrap items-center justify-center gap-4">
            {primaryCta && (
              <a
                href={primaryCta.href}
                target="_blank"
                rel="noopener noreferrer"
                className={`press-btn min-h-[46px] px-6 rounded-site-button inline-flex items-center justify-center gap-2 text-[15px] font-medium w-full sm:w-auto ${
                  theme === "cmd"
                    ? "bg-site-ink text-site-bg hover:brightness-90"
                    : "bg-site-accent text-site-on-accent hover:brightness-95"
                }`}
              >
                {primaryCta.isStore && <MicrosoftStoreIcon size={16} />}
                <span>{primaryCta.label}</span>
              </a>
            )}
            {product.pricing_enabled && (
              <Link
                href={pricingHref}
                className={
                  theme === "stage"
                    ? "min-h-[44px] inline-flex items-center text-[17px] text-site-accent hover:underline"
                    : "press-btn min-h-[46px] px-6 rounded-site-button border border-site-line text-site-ink hover:bg-site-surface inline-flex items-center justify-center text-[15px] font-medium w-full sm:w-auto"
                }
              >
                查看定价{theme === "stage" ? " ›" : ""}
              </Link>
            )}
          </div>
        )}
      </div>
    </section>
  )
}
