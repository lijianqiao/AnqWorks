/**
 * 独立产品官网模块 1：首屏（SiteHero）
 *
 * 支持 10 种变体：
 * - classic：保留原有奶油编辑感首屏与封面图；
 * - centered（展台 stage / 指令 cmd）：居中排印 + 主次按钮；
 * - split-stats（斜幅 slant）：海军蓝斜切色带内左大标题右亮点数字；
 * - split-image（便签 notes）：左文右图（无截图自动降级居中）；
 * - compact-pillbar（圆角 round）：紧凑标题 + 胶囊信息栏（无定价自动隐藏价格格）；
 * - screen（整屏 full）：满屏居中主视觉 + 成对按钮；
 * - left（暗格 slate）：左对齐大标题 + 细边胶囊角标；
 * - album（唱片 vinyl）：左侧方形封面（回退 Logo / 首字）+ 右侧大标题 + 圆形获取按钮；
 * - centered-serif（素墨 ink）：纯黑窄栏居中宋体排印；
 * - grid-backdrop（网格 mesh）：淡网格底纹共享边线格子 + 角标十字。
 */

import Link from "next/link"
import type { ProductDetail, ProductSiteConfig } from "@/lib/types"
import type { HeroVariant, SiteThemeKey } from "@/lib/site-themes"
import {
  formatPlatformsLine,
  getProductShortName,
  getSiteLink,
  pickPreviewPlans,
  resolvePrimaryCta,
  resolveVisualMediaItems,
} from "@/lib/product-site"
import { formatPlanDisplayPrice } from "@/lib/pricing"
import { MicrosoftStoreIcon } from "@/components/ui/microsoft-store-icon"
import { MediaShowcase } from "@/components/product-site/media-showcase"
import { InstallCommandBar } from "@/components/product-site/install-command-bar"

export interface SiteHeroProps {
  product: ProductDetail
  siteConfig: ProductSiteConfig
  theme: SiteThemeKey
  variant: HeroVariant
  basePath: string
  previewQuery: string
  hasDocs: boolean
}

const STATUS_DOT: Record<string, string> = {
  published: "bg-[#24b47e]",
  beta: "bg-[#d4a017]",
  wip: "bg-[#8e8b82]",
}

export function SiteHero({
  product,
  siteConfig,
  theme,
  variant,
  basePath,
  previewQuery,
  hasDocs,
}: SiteHeroProps) {
  const shortName = getProductShortName(product.name)
  const heroTitle = siteConfig.hero_title || product.name
  const heroSubtitle = siteConfig.hero_subtitle || product.summary
  const heroBadge = siteConfig.hero_badge || product.status.toUpperCase()
  const heroImage = siteConfig.hero_image_url || product.cover_url
  const visualMedia = resolveVisualMediaItems(product, siteConfig)
  const hasVisualMedia = visualMedia.length > 0
  const primaryCta = resolvePrimaryCta(product, siteConfig, shortName)
  const secondaryCta = siteConfig.secondary_cta_url
    ? {
        href: siteConfig.secondary_cta_url,
        label: siteConfig.secondary_cta_label || "其它下载",
      }
    : null
  const platformsLine = formatPlatformsLine(product.platforms)
  const metaText = [product.latest_version, platformsLine]
    .filter(Boolean)
    .join(" · ")
  const isLongTitle = Array.from(heroTitle).length > 14
  const pricingHref = `${getSiteLink(basePath, "/pricing")}${previewQuery}`
  const docsHref = `${getSiteLink(basePath, "/docs")}${previewQuery}`
  const githubUrl = product.github_repo
    ? `https://github.com/${product.github_repo}`
    : ""
  const validStats = siteConfig.stats.filter(
    (s) => s.value.trim() || s.label.trim()
  )
  const previewPlans = pickPreviewPlans(product)

  // 计算圆角胶囊栏的价格摘要文案（仅当开启定价且存在档位时显示）
  const pillPriceSummary = (() => {
    if (!product.pricing_enabled || previewPlans.length === 0) return ""
    const prices = previewPlans.map((p) =>
      formatPlanDisplayPrice(p.price_cents, p.currency)
    )
    if (prices.length === 1) return prices[0]
    return `${prices[0]} / ${prices[1]}`
  })()

  // ---------- 1. classic（兼容现有布局） ----------
  if (variant === "classic") {
    return (
      <section className="pt-14 pb-16 sm:pt-20 sm:pb-20 border-b border-site-line">
        <div className="site-wrap space-y-12">
          <div className="max-w-3xl space-y-6">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-2 rounded-full bg-site-surface-2 px-3 py-1 text-xs font-medium text-site-ink tabular-mono">
                <span
                  className={`h-[7px] w-[7px] rounded-full ${
                    STATUS_DOT[product.status] ?? "bg-site-muted"
                  }`}
                />
                {heroBadge}
              </span>
              {product.latest_version && (
                <span className="tabular-mono text-xs font-medium text-site-accent">
                  {product.latest_version}
                </span>
              )}
              {product.platforms.slice(0, 3).map((pf) => (
                <span
                  key={pf}
                  className="tabular-mono text-[11px] px-2.5 py-0.5 rounded-full border border-site-line bg-site-surface text-site-muted"
                >
                  {pf}
                </span>
              ))}
            </div>

            <h1 className="site-h1 text-site-ink">{heroTitle}</h1>

            <p className="text-[17px] leading-[1.7] text-site-muted max-w-2xl">
              {heroSubtitle}
            </p>

            <div className="pt-2 flex flex-wrap items-center gap-3">
              {primaryCta && (
                <a
                  href={primaryCta.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="press-btn h-11 px-5 rounded-site-button bg-site-accent text-site-on-accent inline-flex items-center gap-2 text-[14px] font-medium hover:brightness-95 transition-all"
                >
                  {primaryCta.isStore && <MicrosoftStoreIcon size={16} />}
                  <span>{primaryCta.label}</span>
                  <span aria-hidden="true">↗</span>
                </a>
              )}
              {secondaryCta && (
                <a
                  href={secondaryCta.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="press-btn h-11 px-5 rounded-site-button border border-site-line bg-site-bg hover:bg-site-surface text-site-ink inline-flex items-center gap-1.5 text-[14px] font-medium"
                >
                  <span>{secondaryCta.label}</span>
                  <span aria-hidden="true">↗</span>
                </a>
              )}
              {hasDocs && (
                <Link
                  href={docsHref}
                  className="press-btn h-11 px-5 rounded-site-button border border-site-line bg-site-bg hover:bg-site-surface text-site-ink inline-flex items-center gap-1.5 text-[14px] font-medium"
                >
                  <span>阅读文档</span>
                  <span aria-hidden="true">→</span>
                </Link>
              )}
              {product.pricing_enabled && (
                <Link
                  href={pricingHref}
                  className="press-btn h-11 px-5 rounded-site-button border border-site-line bg-site-surface hover:bg-site-surface-2 text-site-ink inline-flex items-center text-[14px] font-medium"
                >
                  查看定价
                </Link>
              )}
              {githubUrl && primaryCta?.href !== githubUrl && (
                <a
                  href={githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="press-btn h-11 px-4 rounded-site-button border border-site-line bg-site-bg hover:bg-site-surface text-site-muted hover:text-site-ink inline-flex items-center gap-1.5 text-[13.5px]"
                >
                  <span>GitHub</span>
                  <span aria-hidden="true">↗</span>
                </a>
              )}
            </div>

            <InstallCommandBar
              command={siteConfig.install_command}
              hint={siteConfig.install_hint}
              align="left"
            />
          </div>

          {hasVisualMedia && (
            <div className="rounded-site-card border border-site-line bg-site-surface p-2 sm:p-3 shadow-[0_18px_40px_-24px_rgba(20,20,19,0.22)]">
              <MediaShowcase
                items={visualMedia}
                productName={shortName}
                mediaClassName="w-full h-auto max-h-[540px] object-contain rounded-[10px] border border-site-line/80 bg-site-bg mx-auto"
              />
            </div>
          )}
        </div>
      </section>
    )
  }

  // ---------- 2. split-stats（斜幅 slant：海军蓝斜切色带 + 右侧数字） ----------
  if (variant === "split-stats") {
    return (
      <section
        className={`slant-top pt-14 sm:pt-20 ${hasVisualMedia ? "pb-44 sm:pb-56" : "pb-28 sm:pb-36"}`}
        data-long-title={isLongTitle ? "true" : undefined}
      >
        <div className="site-wrap">
          <div
            className={`grid grid-cols-1 gap-10 lg:gap-14 items-end ${
              validStats.length > 0 ? "lg:grid-cols-12" : ""
            }`}
          >
            <div
              className={
                validStats.length > 0 ? "lg:col-span-8 space-y-6" : "max-w-3xl space-y-6"
              }
            >
              {siteConfig.hero_badge && (
                <p className="text-[15px] font-semibold text-site-accent">
                  {siteConfig.hero_badge}
                </p>
              )}
              <h1 className="site-h1 text-white">{heroTitle}</h1>
              <p className="text-[18px] leading-[1.6] text-white/75 max-w-2xl">
                {heroSubtitle}
              </p>
              <div className="pt-2 flex flex-wrap items-center gap-4">
                {primaryCta && (
                  <a
                    href={primaryCta.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="press-btn min-h-[44px] px-6 rounded-site-button bg-site-accent text-site-on-accent inline-flex items-center gap-2 text-[15px] font-semibold hover:brightness-95 transition-all"
                  >
                    {primaryCta.isStore && <MicrosoftStoreIcon size={16} />}
                    <span>{primaryCta.label}</span>
                    <span aria-hidden="true">→</span>
                  </a>
                )}
                {secondaryCta && (
                  <a
                    href={secondaryCta.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="press-btn min-h-[44px] px-5 rounded-site-button border border-white/25 hover:bg-white/10 text-white inline-flex items-center gap-1.5 text-[14.5px] font-medium"
                  >
                    <span>{secondaryCta.label}</span>
                    <span aria-hidden="true">↗</span>
                  </a>
                )}
                {product.pricing_enabled ? (
                  <Link
                    href={pricingHref}
                    className="min-h-[44px] inline-flex items-center gap-1.5 text-[15px] font-semibold text-white hover:opacity-85"
                  >
                    <span>查看定价</span>
                    <span aria-hidden="true">→</span>
                  </Link>
                ) : hasDocs ? (
                  <Link
                    href={docsHref}
                    className="min-h-[44px] inline-flex items-center gap-1.5 text-[15px] font-semibold text-white hover:opacity-85"
                  >
                    <span>阅读文档</span>
                    <span aria-hidden="true">→</span>
                  </Link>
                ) : null}
              </div>
              <InstallCommandBar
                command={siteConfig.install_command}
                hint={siteConfig.install_hint}
                align="left"
                inverted
              />
              {metaText && (
                <p className="text-[13px] text-white/55 tabular-mono">
                  {metaText}
                </p>
              )}
            </div>

            {validStats.length > 0 && (
              <div className="lg:col-span-4 lg:border-l lg:border-white/15 lg:pl-8 grid grid-cols-3 lg:grid-cols-1 gap-4">
                {validStats.map((st, idx) => (
                  <div key={idx} className="py-1.5">
                    <div className="text-[28px] sm:text-[34px] font-light tracking-[-0.02em] leading-tight text-white">
                      {st.value}
                    </div>
                    <div className="mt-1 text-[13.5px] text-white/65">
                      {st.label}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>
    )
  }

  // ---------- 3. split-image（便签 notes：左文右图，无图降级居中） ----------
  if (variant === "split-image") {
    return (
      <section
        className="py-16 sm:py-20"
        data-long-title={isLongTitle ? "true" : undefined}
      >
        <div className="site-wrap">
          <div
            className={
              hasVisualMedia
                ? "grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center"
                : "max-w-3xl mx-auto text-center"
            }
          >
            <div
              className={
                hasVisualMedia
                  ? "lg:col-span-5 space-y-5"
                  : "space-y-5 flex flex-col items-center"
              }
            >
              {heroBadge && (
                <p className="text-[14px] text-site-muted">{heroBadge}</p>
              )}
              <h1 className="site-h1 text-site-ink">{heroTitle}</h1>
              <p className="text-[17px] leading-[1.65] text-site-muted">
                {heroSubtitle}
              </p>
              <div
                className={`pt-2 flex flex-wrap items-center gap-3 ${
                  hasVisualMedia ? "" : "justify-center"
                }`}
              >
                {primaryCta && (
                  <a
                    href={primaryCta.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="press-btn min-h-[44px] px-5 rounded-site-button bg-site-accent text-site-on-accent inline-flex items-center gap-2 text-[15px] font-medium hover:brightness-95 w-full sm:w-auto justify-center"
                  >
                    {primaryCta.isStore && <MicrosoftStoreIcon size={16} />}
                    <span>{primaryCta.label}</span>
                  </a>
                )}
                {secondaryCta && (
                  <a
                    href={secondaryCta.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="press-btn min-h-[44px] px-5 rounded-site-button border border-site-line bg-site-bg hover:bg-site-surface text-site-ink inline-flex items-center justify-center gap-1.5 text-[15px] font-medium shadow-xs w-full sm:w-auto"
                  >
                    <span>{secondaryCta.label}</span>
                    <span aria-hidden="true">↗</span>
                  </a>
                )}
                {product.pricing_enabled ? (
                  <Link
                    href={pricingHref}
                    className="press-btn min-h-[44px] px-5 rounded-site-button border border-site-line bg-site-bg hover:bg-site-surface text-site-ink inline-flex items-center justify-center text-[15px] font-medium shadow-xs w-full sm:w-auto"
                  >
                    查看定价
                  </Link>
                ) : hasDocs ? (
                  <Link
                    href={docsHref}
                    className="press-btn min-h-[44px] px-5 rounded-site-button border border-site-line bg-site-bg hover:bg-site-surface text-site-ink inline-flex items-center justify-center text-[15px] font-medium shadow-xs w-full sm:w-auto"
                  >
                    阅读文档
                  </Link>
                ) : null}
              </div>
              <InstallCommandBar
                command={siteConfig.install_command}
                hint={siteConfig.install_hint}
                align={hasVisualMedia ? "left" : "center"}
              />
              {metaText && (
                <p className="text-[13px] text-site-muted tabular-mono">
                  {metaText}
                </p>
              )}
            </div>

            {hasVisualMedia && (
              <div className="lg:col-span-7">
                <div className="rounded-site-card border border-site-line bg-site-surface p-2.5 shadow-[0_4px_18px_rgba(0,0,0,0.05)]">
                  <MediaShowcase
                    items={visualMedia}
                    productName={shortName}
                    mediaClassName="w-full h-auto max-h-[460px] object-contain rounded-[8px] bg-site-bg mx-auto"
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      </section>
    )
  }

  // ---------- 4. compact-pillbar（圆角 round：紧凑标题 + 胶囊信息栏） ----------
  if (variant === "compact-pillbar") {
    const pillCols: Array<{ label: string; value: string }> = [
      ...(platformsLine ? [{ label: "适用平台", value: platformsLine }] : []),
      ...(product.latest_version
        ? [{ label: "最新版本", value: product.latest_version }]
        : []),
      ...(pillPriceSummary
        ? [{ label: "价格方案", value: pillPriceSummary }]
        : []),
    ]
    const pillGridClass =
      pillCols.length <= 1
        ? "sm:grid-cols-1"
        : pillCols.length === 2
          ? "sm:grid-cols-2"
          : "sm:grid-cols-3"

    return (
      <section
        className="pt-12 sm:pt-16 pb-8 text-center"
        data-long-title={isLongTitle ? "true" : undefined}
      >
        <div className="site-wrap space-y-4">
          <h1 className="site-h1 text-site-ink max-w-2xl mx-auto">
            {heroTitle}
          </h1>
          <p className="text-[16px] leading-[1.6] text-site-muted max-w-xl mx-auto">
            {heroSubtitle}
          </p>

          {(pillCols.length > 0 || primaryCta) && (
            <div className="mt-7 max-w-[820px] mx-auto rounded-[20px] md:rounded-full border border-site-line bg-site-bg shadow-[0_3px_14px_rgba(0,0,0,0.08)] p-2.5 md:pl-4 flex flex-col md:flex-row md:items-center gap-2">
              {pillCols.length > 0 && (
                <div
                  className={`flex-1 grid grid-cols-1 ${pillGridClass} md:divide-x divide-site-line text-left`}
                >
                  {pillCols.map((col) => (
                    <div key={col.label} className="px-4 py-1.5">
                      <div className="text-[11px] font-semibold text-site-ink">
                        {col.label}
                      </div>
                      <div className="text-[13.5px] text-site-muted truncate">
                        {col.value}
                      </div>
                    </div>
                  ))}
                </div>
              )}
              {primaryCta && (
                <a
                  href={primaryCta.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="press-btn shrink-0 min-h-[48px] px-6 rounded-full bg-site-accent text-site-on-accent inline-flex items-center justify-center gap-2 text-[15px] font-semibold transition-transform hover:scale-[1.03]"
                >
                  {primaryCta.isStore && <MicrosoftStoreIcon size={16} />}
                  <span>{primaryCta.label}</span>
                </a>
              )}
            </div>
          )}

          {(secondaryCta || siteConfig.install_command || siteConfig.install_hint) && (
            <div className="pt-2 flex flex-col items-center gap-3">
              {secondaryCta && (
                <a
                  href={secondaryCta.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[14px] font-medium text-site-ink hover:underline"
                >
                  {secondaryCta.label} ↗
                </a>
              )}
              <InstallCommandBar
                command={siteConfig.install_command}
                hint={siteConfig.install_hint}
                align="center"
              />
            </div>
          )}
        </div>
      </section>
    )
  }

  // ---------- 5. screen（整屏 full：满屏一屏聚焦） ----------
  if (variant === "screen") {
    return (
      <section
        className="min-h-[640px] lg:min-h-[760px] bg-site-surface flex flex-col justify-between text-center px-5 sm:px-6 pt-16 sm:pt-20 pb-14"
        data-long-title={isLongTitle ? "true" : undefined}
      >
        <div className="site-wrap space-y-3">
          <h1 className="site-h1 text-site-ink max-w-3xl mx-auto">
            {heroTitle}
          </h1>
          <p className="text-[15px] text-site-muted max-w-xl mx-auto">
            {siteConfig.hero_badge || heroSubtitle}
          </p>
        </div>

        <div className="site-wrap my-8 flex items-center justify-center flex-1">
          {hasVisualMedia ? (
            <div className="w-full max-w-[880px]">
              <MediaShowcase
                items={visualMedia}
                productName={shortName}
                mediaClassName="w-full max-w-[880px] max-h-[420px] object-contain rounded-site-card border border-site-line shadow-[0_24px_48px_-20px_rgba(0,0,0,0.18)] bg-site-bg mx-auto"
              />
            </div>
          ) : (
            <p className="text-[18px] leading-[1.7] text-site-muted max-w-xl">
              {heroSubtitle}
            </p>
          )}
        </div>

        <div className="site-wrap space-y-4">
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-5">
            {primaryCta && (
              <a
                href={primaryCta.href}
                target="_blank"
                rel="noopener noreferrer"
                className="press-btn min-h-[44px] w-full sm:w-auto sm:min-w-[220px] px-6 rounded-site-button bg-site-accent text-site-on-accent inline-flex items-center justify-center gap-2 text-[14px] font-medium hover:brightness-95"
              >
                {primaryCta.isStore && <MicrosoftStoreIcon size={15} />}
                <span>{primaryCta.label}</span>
              </a>
            )}
            {secondaryCta && (
              <a
                href={secondaryCta.href}
                target="_blank"
                rel="noopener noreferrer"
                className="press-btn min-h-[44px] w-full sm:w-auto sm:min-w-[180px] px-6 rounded-site-button bg-white/80 hover:bg-white text-site-ink border border-site-line inline-flex items-center justify-center gap-1.5 text-[14px] font-medium"
              >
                <span>{secondaryCta.label}</span>
                <span aria-hidden="true">↗</span>
              </a>
            )}
            {product.pricing_enabled ? (
              <Link
                href={pricingHref}
                className="press-btn min-h-[44px] w-full sm:w-auto sm:min-w-[220px] px-6 rounded-site-button bg-white/80 hover:bg-white text-site-ink border border-site-line inline-flex items-center justify-center text-[14px] font-medium"
              >
                查看定价
              </Link>
            ) : hasDocs ? (
              <Link
                href={docsHref}
                className="press-btn min-h-[44px] w-full sm:w-auto sm:min-w-[220px] px-6 rounded-site-button bg-white/80 hover:bg-white text-site-ink border border-site-line inline-flex items-center justify-center text-[14px] font-medium"
              >
                阅读文档
              </Link>
            ) : null}
          </div>
          <InstallCommandBar
            command={siteConfig.install_command}
            hint={siteConfig.install_hint}
            align="center"
          />
          {metaText && (
            <p className="text-[12.5px] text-site-muted tabular-mono">
              {metaText}
            </p>
          )}
        </div>
      </section>
    )
  }

  // ---------- 6. left（暗格 slate：左对齐大标题 + 细边胶囊角标） ----------
  if (variant === "left") {
    return (
      <section
        className="pt-20 sm:pt-28 pb-14"
        data-long-title={isLongTitle ? "true" : undefined}
      >
        <div className="site-wrap space-y-6">
          {heroBadge && (
            <div className="inline-flex items-center gap-2 rounded-full border border-site-line px-3 py-1 text-[13px] text-site-muted">
              <span className="h-1.5 w-1.5 rounded-full bg-site-accent" />
              <span>{heroBadge}</span>
            </div>
          )}
          <h1 className="site-h1 text-site-ink max-w-4xl">{heroTitle}</h1>
          <p className="text-[18px] sm:text-[19px] leading-[1.6] text-site-muted max-w-2xl">
            {heroSubtitle}
          </p>
          <div className="pt-2 flex flex-wrap items-center gap-4">
            {primaryCta && (
              <a
                href={primaryCta.href}
                target="_blank"
                rel="noopener noreferrer"
                className="press-btn min-h-[44px] px-5 rounded-site-button bg-site-accent text-site-on-accent inline-flex items-center gap-2 text-[14px] font-medium hover:brightness-110 w-full sm:w-auto justify-center"
              >
                {primaryCta.isStore && <MicrosoftStoreIcon size={15} />}
                <span>{primaryCta.label}</span>
              </a>
            )}
            {secondaryCta && (
              <a
                href={secondaryCta.href}
                target="_blank"
                rel="noopener noreferrer"
                className="press-btn min-h-[44px] px-5 rounded-site-button border border-site-line hover:bg-site-surface text-site-ink inline-flex items-center justify-center gap-1.5 text-[14px] font-medium w-full sm:w-auto"
              >
                <span>{secondaryCta.label}</span>
                <span aria-hidden="true">↗</span>
              </a>
            )}
            {product.pricing_enabled ? (
              <Link
                href={pricingHref}
                className="min-h-[44px] inline-flex items-center gap-1.5 text-[14px] font-medium text-site-ink hover:opacity-80"
              >
                <span>查看定价</span>
                <span aria-hidden="true">→</span>
              </Link>
            ) : hasDocs ? (
              <Link
                href={docsHref}
                className="min-h-[44px] inline-flex items-center gap-1.5 text-[14px] font-medium text-site-ink hover:opacity-80"
              >
                <span>阅读文档</span>
                <span aria-hidden="true">→</span>
              </Link>
            ) : null}
          </div>
          <InstallCommandBar
            command={siteConfig.install_command}
            hint={siteConfig.install_hint}
            align="left"
          />
          {metaText && (
            <p className="text-[13px] text-site-muted tabular-mono pt-1">
              {metaText}
            </p>
          )}
        </div>
      </section>
    )
  }

  // ---------- 7. album（唱片 vinyl：专辑式方形封面 + 播放行动条） ----------
  if (variant === "album") {
    const coverImg = heroImage || siteConfig.logo_url
    return (
      <section
        className="pt-12 sm:pt-16 pb-8"
        data-long-title={isLongTitle ? "true" : undefined}
      >
        <div className="site-wrap space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-[224px_minmax(0,1fr)] gap-7 sm:gap-9 items-end">
            <div className="w-[160px] h-[160px] md:w-[224px] md:h-[224px] rounded-site-card bg-site-surface-2 overflow-hidden flex items-center justify-center shadow-[0_12px_40px_rgba(0,0,0,0.6)] border border-site-line shrink-0">
              {coverImg ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={coverImg}
                  alt={shortName}
                  className="w-full h-full object-cover object-center"
                />
              ) : (
                <span className="text-[72px] font-bold text-site-accent">
                  {shortName.slice(0, 1).toUpperCase()}
                </span>
              )}
            </div>

            <div className="space-y-3 min-w-0">
              {heroBadge && (
                <div className="text-[13.5px] font-semibold text-site-ink">
                  {heroBadge}
                </div>
              )}
              <h1 className="site-h1 text-site-ink">{heroTitle}</h1>
              <p className="text-[16px] leading-[1.6] text-site-muted max-w-2xl">
                {heroSubtitle}
              </p>
              {metaText && (
                <p className="text-[13.5px] text-site-muted">
                  <strong className="text-site-ink font-semibold">
                    {shortName}
                  </strong>{" "}
                  · {metaText}
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            {primaryCta && (
              <>
                <a
                  href={primaryCta.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={primaryCta.label}
                  className="hidden sm:inline-flex h-14 w-14 rounded-full bg-site-accent text-site-on-accent items-center justify-center transition-transform duration-150 hover:scale-[1.06] shrink-0"
                >
                  <svg
                    width="22"
                    height="22"
                    viewBox="0 0 24 24"
                    fill="currentColor"
                    className="ml-0.5"
                    aria-hidden="true"
                  >
                    <path d="M6 4l14 8-14 8z" />
                  </svg>
                </a>
                <a
                  href={primaryCta.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="press-btn min-h-[48px] px-7 rounded-site-button bg-site-accent text-site-on-accent inline-flex items-center justify-center gap-2 text-[15px] font-bold hover:brightness-110 w-full sm:w-auto"
                >
                  {primaryCta.isStore && <MicrosoftStoreIcon size={16} />}
                  <span>{primaryCta.label}</span>
                </a>
              </>
            )}
            {secondaryCta && (
              <a
                href={secondaryCta.href}
                target="_blank"
                rel="noopener noreferrer"
                className="press-btn min-h-[48px] px-6 rounded-site-button border border-site-muted/60 hover:border-site-ink text-site-ink inline-flex items-center justify-center gap-1.5 text-[15px] font-bold w-full sm:w-auto"
              >
                <span>{secondaryCta.label}</span>
                <span aria-hidden="true">↗</span>
              </a>
            )}
            {product.pricing_enabled ? (
              <Link
                href={pricingHref}
                className="press-btn min-h-[48px] px-7 rounded-site-button border border-site-muted/60 hover:border-site-ink text-site-ink inline-flex items-center justify-center text-[15px] font-bold w-full sm:w-auto"
              >
                查看定价
              </Link>
            ) : hasDocs ? (
              <Link
                href={docsHref}
                className="press-btn min-h-[48px] px-7 rounded-site-button border border-site-muted/60 hover:border-site-ink text-site-ink inline-flex items-center justify-center text-[15px] font-bold w-full sm:w-auto"
              >
                阅读文档
              </Link>
            ) : null}
          </div>

          <InstallCommandBar
            command={siteConfig.install_command}
            hint={siteConfig.install_hint}
            align="left"
          />
        </div>
      </section>
    )
  }

  // ---------- 8. centered-serif（素墨 ink：640px 窄栏居中宋体） ----------
  if (variant === "centered-serif") {
    return (
      <section
        className="pt-24 sm:pt-32 pb-16 text-center"
        data-long-title={isLongTitle ? "true" : undefined}
      >
        <div className="max-w-[640px] mx-auto px-5 space-y-6">
          {heroBadge && (
            <p className="text-[14px] text-site-muted">{heroBadge}</p>
          )}
          <h1 className="site-h1 text-site-ink">{heroTitle}</h1>
          <p className="text-[17px] leading-[1.7] text-site-muted max-w-lg mx-auto">
            {heroSubtitle}
          </p>
          <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
            {primaryCta && (
              <a
                href={primaryCta.href}
                target="_blank"
                rel="noopener noreferrer"
                className="press-btn min-h-[44px] px-6 rounded-site-button bg-site-accent text-site-on-accent inline-flex items-center justify-center gap-2 text-[14px] font-medium hover:brightness-90 w-full sm:w-auto"
              >
                {primaryCta.isStore && <MicrosoftStoreIcon size={15} />}
                <span>{primaryCta.label}</span>
              </a>
            )}
            {secondaryCta && (
              <a
                href={secondaryCta.href}
                target="_blank"
                rel="noopener noreferrer"
                className="press-btn min-h-[44px] px-6 rounded-site-button border border-site-line hover:border-site-muted text-site-ink inline-flex items-center justify-center gap-1.5 text-[14px] font-medium w-full sm:w-auto"
              >
                <span>{secondaryCta.label}</span>
                <span aria-hidden="true">↗</span>
              </a>
            )}
            {product.pricing_enabled ? (
              <Link
                href={pricingHref}
                className="press-btn min-h-[44px] px-6 rounded-site-button border border-site-line hover:border-site-muted text-site-ink inline-flex items-center justify-center text-[14px] font-medium w-full sm:w-auto"
              >
                查看定价
              </Link>
            ) : hasDocs ? (
              <Link
                href={docsHref}
                className="press-btn min-h-[44px] px-6 rounded-site-button border border-site-line hover:border-site-muted text-site-ink inline-flex items-center justify-center text-[14px] font-medium w-full sm:w-auto"
              >
                阅读文档
              </Link>
            ) : null}
          </div>
          <InstallCommandBar
            command={siteConfig.install_command}
            hint={siteConfig.install_hint}
            align="center"
          />
          {metaText && (
            <p className="text-[12.5px] text-site-muted tabular-mono pt-1">
              {metaText}
            </p>
          )}
        </div>
      </section>
    )
  }

  // ---------- 9. grid-backdrop（网格 mesh：淡网格底纹 + 角标十字） ----------
  if (variant === "grid-backdrop") {
    return (
      <section
        className="relative border-b border-site-line mesh-grid-bg py-20 sm:py-28 px-5 sm:px-10 text-center"
        data-long-title={isLongTitle ? "true" : undefined}
      >
        <div className="max-w-3xl mx-auto space-y-6">
          {heroBadge && (
            <div className="inline-flex items-center gap-2 rounded-full border border-site-line bg-site-bg px-3.5 py-1 text-[13px] text-site-muted">
              {heroBadge}
            </div>
          )}
          <h1 className="site-h1 text-site-ink">{heroTitle}</h1>
          <p className="text-[17px] sm:text-[18px] leading-[1.65] text-site-muted max-w-xl mx-auto bg-site-bg/85 px-2">
            {heroSubtitle}
          </p>
          <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
            {primaryCta && (
              <a
                href={primaryCta.href}
                target="_blank"
                rel="noopener noreferrer"
                className="press-btn min-h-[44px] px-5 rounded-site-button bg-site-ink text-site-bg inline-flex items-center justify-center gap-2 text-[14px] font-medium hover:brightness-90 w-full sm:w-auto"
              >
                {primaryCta.isStore && <MicrosoftStoreIcon size={15} />}
                <span>{primaryCta.label}</span>
              </a>
            )}
            {secondaryCta && (
              <a
                href={secondaryCta.href}
                target="_blank"
                rel="noopener noreferrer"
                className="press-btn min-h-[44px] px-5 rounded-site-button border border-site-line bg-site-bg hover:bg-site-surface text-site-ink inline-flex items-center justify-center gap-1.5 text-[14px] font-medium w-full sm:w-auto"
              >
                <span>{secondaryCta.label}</span>
                <span aria-hidden="true">↗</span>
              </a>
            )}
            {product.pricing_enabled ? (
              <Link
                href={pricingHref}
                className="press-btn min-h-[44px] px-5 rounded-site-button border border-site-line bg-site-bg hover:bg-site-surface text-site-ink inline-flex items-center justify-center text-[14px] font-medium w-full sm:w-auto"
              >
                查看定价
              </Link>
            ) : hasDocs ? (
              <Link
                href={docsHref}
                className="press-btn min-h-[44px] px-5 rounded-site-button border border-site-line bg-site-bg hover:bg-site-surface text-site-ink inline-flex items-center justify-center text-[14px] font-medium w-full sm:w-auto"
              >
                阅读文档
              </Link>
            ) : null}
          </div>
          <InstallCommandBar
            command={siteConfig.install_command}
            hint={siteConfig.install_hint}
            align="center"
          />
          {metaText && (
            <p className="text-[12.5px] text-site-muted tabular-mono pt-1">
              {metaText}
            </p>
          )}
        </div>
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

  // ---------- 10. centered（展台 stage / 指令 cmd） ----------
  const isCmd = theme === "cmd"
  return (
    <section
      className="pt-16 sm:pt-24 pb-12 text-center"
      data-long-title={isLongTitle ? "true" : undefined}
    >
      <div className="site-wrap max-w-3xl space-y-5">
        {heroBadge && (
          <p className="inline-flex items-center gap-2 text-[14px] sm:text-[16px] text-site-muted">
            {isCmd && (
              <span className="h-1.5 w-1.5 rounded-full bg-site-accent" />
            )}
            <span>{heroBadge}</span>
          </p>
        )}
        <h1 className="site-h1 text-site-ink">{heroTitle}</h1>
        <p className="text-[17px] sm:text-[20px] leading-[1.5] text-site-muted max-w-2xl mx-auto">
          {heroSubtitle}
        </p>

        <div className="pt-3 flex flex-wrap items-center justify-center gap-4">
          {primaryCta && (
            <a
              href={primaryCta.href}
              target="_blank"
              rel="noopener noreferrer"
              className={`press-btn min-h-[46px] px-6 rounded-site-button inline-flex items-center justify-center gap-2 text-[15px] font-medium transition-all w-full sm:w-auto ${
                isCmd
                  ? "bg-site-ink text-site-bg hover:brightness-90"
                  : "bg-site-accent text-site-on-accent hover:brightness-95"
              }`}
            >
              {primaryCta.isStore && <MicrosoftStoreIcon size={16} />}
              <span>{primaryCta.label}</span>
            </a>
          )}
          {secondaryCta && (
            <a
              href={secondaryCta.href}
              target="_blank"
              rel="noopener noreferrer"
              className="press-btn min-h-[46px] px-6 rounded-site-button border border-site-line hover:bg-site-surface text-site-ink inline-flex items-center justify-center gap-1.5 text-[15px] font-medium w-full sm:w-auto"
            >
              <span>{secondaryCta.label}</span>
              <span aria-hidden="true">↗</span>
            </a>
          )}
          {product.pricing_enabled ? (
            isCmd ? (
              <Link
                href={pricingHref}
                className="press-btn min-h-[46px] px-6 rounded-site-button border border-site-line hover:bg-site-surface text-site-ink inline-flex items-center justify-center text-[15px] font-medium w-full sm:w-auto"
              >
                查看定价
              </Link>
            ) : (
              <Link
                href={pricingHref}
                className="min-h-[44px] inline-flex items-center gap-1 text-[17px] text-site-accent hover:underline"
              >
                <span>查看定价</span>
                <span aria-hidden="true">›</span>
              </Link>
            )
          ) : hasDocs ? (
            <Link
              href={docsHref}
              className={`min-h-[44px] inline-flex items-center gap-1 text-[15px] ${
                isCmd
                  ? "press-btn px-6 rounded-site-button border border-site-line text-site-ink hover:bg-site-surface"
                  : "text-site-accent hover:underline text-[17px]"
              }`}
            >
              <span>阅读文档</span>
              <span aria-hidden="true">{isCmd ? "→" : "›"}</span>
            </Link>
          ) : null}
        </div>

        <InstallCommandBar
          command={siteConfig.install_command}
          hint={siteConfig.install_hint}
          align="center"
        />

        {metaText && (
          <p className="text-[13px] text-site-muted tabular-mono pt-1">
            {metaText}
          </p>
        )}
      </div>
    </section>
  )
}
