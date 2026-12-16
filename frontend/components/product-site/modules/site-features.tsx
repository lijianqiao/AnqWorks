/**
 * 独立产品官网模块 4：核心特性（SiteFeatures）
 *
 * 支持 11 种布局变体：
 * - classic-grid：现有 3 列卡片网格；
 * - tiles-2x2（展台 stage）：明暗相间 2×2 大展板；
 * - columns-4（斜幅 slant）：4 栏左侧细线分隔；
 * - icon-cards-2x2（便签 notes）：2×2 轻量线描图标卡；
 * - square-cards-4（圆角 round）：4 张方形视觉卡；
 * - screens（整屏 full）：一屏一个特性、明暗交替（最多 3 屏）；
 * - bento（暗格 slate）：大小格 2+1 / 1+2 拼排；
 * - palette（指令 cmd）：交互式命令面板列表；
 * - shelf（唱片 vinyl）：专辑架式 4 张方形卡；
 * - serif-blocks（素墨 ink）：640px 窄栏宋体段落 + 淡大字；
 * - cells-2x2（网格 mesh）：共用边线格子 + 角标十字。
 *
 * 降级策略：
 * - 特性为空时返回 `null`；
 * - 特性只有 1~2 条时多栏变体自动退成单列清晰列表；3 条时在 2 列网格下第 3 项自动跨两格；
 * - 每条特性有 `image_url` 时展示局部截图，无图时展示 `badge` 或标题首字大字。
 */

import Link from "next/link"
import type {
  ProductDetail,
  ProductSiteConfig,
  ProductSiteFeature,
} from "@/lib/types"
import type { FeaturesVariant } from "@/lib/site-themes"
import {
  getFeatureGlyph,
  getProductShortName,
  getSiteLink,
  resolvePrimaryCta,
} from "@/lib/product-site"
import { CommandPaletteFeatures } from "./command-palette-features"

export interface SiteFeaturesProps {
  product: ProductDetail
  siteConfig: ProductSiteConfig
  variant: FeaturesVariant
  basePath: string
  previewQuery: string
  docCount: number
}

function NotesLineIcon({ index }: { index: number }) {
  const kind = index % 4
  return (
    <span
      className="h-11 w-11 shrink-0 text-site-ink inline-flex items-center justify-center"
      aria-hidden="true"
    >
      <svg
        width="40"
        height="40"
        viewBox="0 0 48 48"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {kind === 0 && (
          <>
            <circle cx="24" cy="24" r="15" />
            <path d="M24 9v15h15" />
            <path d="M24 24 L35 34" stroke="var(--site-accent)" />
          </>
        )}
        {kind === 1 && (
          <>
            <path d="M10 14h28" />
            <path d="M10 24h20" stroke="var(--site-accent)" />
            <path d="M10 34h12" />
          </>
        )}
        {kind === 2 && (
          <>
            <rect x="8" y="12" width="32" height="24" rx="5" />
            <path d="M15 24h10" />
            <circle cx="33" cy="24" r="3" fill="var(--site-accent)" stroke="none" />
          </>
        )}
        {kind === 3 && (
          <>
            <path d="M8 17l16-8 16 8-16 8z" />
            <path d="M8 17v14l16 8 16-8V17" />
            <path d="M24 25v14" stroke="var(--site-accent)" />
          </>
        )}
      </svg>
    </span>
  )
}

function FeatureMediaOrGlyph({
  feat,
  glyphClassName,
  imgClassName,
}: {
  feat: ProductSiteFeature
  glyphClassName: string
  imgClassName?: string
}) {
  if (feat.image_url.trim()) {
    return (
      /* eslint-disable-next-line @next/next/no-img-element */
      <img
        src={feat.image_url}
        alt={feat.title}
        className={
          imgClassName ??
          "w-full aspect-[4/3] object-contain rounded-[10px] border border-site-line bg-site-bg"
        }
      />
    )
  }
  return <div className={glyphClassName}>{getFeatureGlyph(feat)}</div>
}

export function SiteFeatures({
  product,
  siteConfig,
  variant,
  basePath,
  previewQuery,
  docCount,
}: SiteFeaturesProps) {
  const allFeatures = siteConfig.features.filter(
    (f) => f.title.trim() || f.description.trim()
  )
  if (allFeatures.length === 0) return null

  const shortName = getProductShortName(product.name)
  const primaryCta = resolvePrimaryCta(product, siteConfig, shortName)
  const docsHref = `${getSiteLink(basePath, "/docs")}${previewQuery}`
  const pricingHref = `${getSiteLink(basePath, "/pricing")}${previewQuery}`

  // ---------- 1. classic-grid（兼容现有三列） ----------
  if (variant === "classic-grid") {
    return (
      <section className="py-16 border-b border-site-line">
        <div className="site-wrap space-y-8">
          <div className="flex items-end justify-between gap-4">
            <h2 className="site-h2 text-site-ink">核心特性</h2>
            {docCount > 0 && (
              <Link
                href={docsHref}
                className="text-sm text-site-accent hover:underline"
              >
                浏览全部文档（{docCount} 篇）→
              </Link>
            )}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {allFeatures.map((feat, idx) => (
              <article
                key={`${feat.title}-${idx}`}
                className="rounded-site-card border border-site-line bg-site-surface/80 p-6 space-y-3"
              >
                {feat.badge.trim() && (
                  <span className="inline-block tabular-mono text-[11px] px-2.5 py-0.5 rounded-full bg-site-bg border border-site-line text-site-accent">
                    {feat.badge}
                  </span>
                )}
                <h3 className="text-[17px] font-medium text-site-ink">
                  {feat.title}
                </h3>
                <p className="text-[14px] leading-[1.7] text-site-muted">
                  {feat.description}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>
    )
  }

  // ---------- 2. palette（指令 cmd：交互命令面板） ----------
  if (variant === "palette") {
    const items = allFeatures.slice(0, 6)
    return (
      <section id="features" className="py-6 sm:py-10" data-reveal="">
        <div className="site-wrap">
          <CommandPaletteFeatures
            productName={shortName}
            version={product.latest_version}
            promptText={siteConfig.hero_title || product.summary}
            features={items}
          />
        </div>
      </section>
    )
  }

  // ---------- 3. screens（整屏 full：一屏一特性、明暗交替，最多 3 屏） ----------
  if (variant === "screens") {
    const items = allFeatures.slice(0, 3)
    return (
      <div id="features">
        {items.map((feat, idx) => {
          const isDark = idx % 2 === 0
          return (
            <section
              key={`${feat.title}-${idx}`}
              className={`min-h-[640px] lg:min-h-[760px] flex flex-col justify-between text-center px-5 sm:px-6 py-16 sm:py-20 ${
                isDark
                  ? "bg-site-ink text-white"
                  : "bg-site-surface text-site-ink"
              }`}
              data-reveal=""
            >
              <div className="site-wrap max-w-2xl space-y-2.5">
                {feat.badge.trim() && (
                  <p className="text-[13px] opacity-65">{feat.badge}</p>
                )}
                <h2 className="site-h2">{feat.title}</h2>
                <p
                  className={`text-[15.5px] leading-[1.65] ${
                    isDark ? "text-white/70" : "text-site-muted"
                  }`}
                >
                  {feat.description}
                </p>
              </div>

              <div className="site-wrap my-8 flex items-center justify-center flex-1">
                {feat.image_url.trim() ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={feat.image_url}
                    alt={feat.title}
                    className="w-full max-w-[820px] max-h-[380px] object-cover object-center rounded-site-card"
                  />
                ) : (
                  <div className="text-[clamp(88px,15vw,180px)] font-medium tracking-[-0.05em] leading-none select-none">
                    {getFeatureGlyph(feat)}
                  </div>
                )}
              </div>

              {(primaryCta || product.pricing_enabled) && (
                <div className="site-wrap flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-5">
                  {primaryCta && (
                    <a
                      href={primaryCta.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="press-btn min-h-[44px] w-full sm:w-auto sm:min-w-[200px] px-6 rounded-site-button bg-site-accent text-site-on-accent inline-flex items-center justify-center text-[14px] font-medium hover:brightness-95"
                    >
                      {primaryCta.label}
                    </a>
                  )}
                  {product.pricing_enabled && (
                    <Link
                      href={pricingHref}
                      className={`press-btn min-h-[44px] w-full sm:w-auto sm:min-w-[200px] px-6 rounded-site-button inline-flex items-center justify-center text-[14px] font-medium ${
                        isDark
                          ? "bg-white/12 hover:bg-white/20 text-white"
                          : "bg-white hover:bg-white/90 text-site-ink border border-site-line"
                      }`}
                    >
                      查看定价
                    </Link>
                  )}
                </div>
              )}
            </section>
          )
        })}
      </div>
    )
  }

  // ---------- 4. serif-blocks（素墨 ink：窄栏居中宋体 + 淡大字） ----------
  if (variant === "serif-blocks") {
    const items = allFeatures.slice(0, 4)
    return (
      <section id="features" className="py-12">
        <div className="max-w-[640px] mx-auto px-5 divide-y divide-site-line/60">
          {items.map((feat, idx) => (
            <article
              key={`${feat.title}-${idx}`}
              className="py-16 sm:py-24 text-center space-y-4"
              data-reveal="fade"
              style={{ ["--reveal-index" as string]: idx }}
            >
              {feat.badge.trim() && (
                <div className="text-[13px] text-site-muted">{feat.badge}</div>
              )}
              <h3 className="font-site-heading text-[24px] sm:text-[32px] font-medium leading-[1.35] text-site-ink">
                {feat.title}
              </h3>
              <p className="text-[15.5px] leading-[1.75] text-site-muted max-w-lg mx-auto">
                {feat.description}
              </p>
              <div className="pt-4">
                <FeatureMediaOrGlyph
                  feat={feat}
                  glyphClassName="font-site-heading text-[64px] sm:text-[76px] leading-none text-site-ink/15 select-none"
                  imgClassName="w-full max-h-[340px] object-contain border border-site-line mx-auto"
                />
              </div>
            </article>
          ))}
        </div>
      </section>
    )
  }

  // 以下多栏布局统一取前 4 条，不足 3 条时退成单列
  const items = allFeatures.slice(0, 4)
  const isFew = items.length < 3

  // ---------- 5. tiles-2x2（展台 stage：明暗相间 2×2 大展板） ----------
  if (variant === "tiles-2x2") {
    return (
      <section id="features" className="px-0 sm:px-3 py-4">
        <div
          className={`grid gap-3 ${
            items.length === 1
              ? "grid-cols-1 max-w-4xl mx-auto"
              : "grid-cols-1 md:grid-cols-2"
          }`}
        >
          {items.map((feat, idx) => {
            const isDark = !isFew && (idx === 1 || idx === 2)
            const spanLast = items.length === 3 && idx === 2 ? "md:col-span-2" : ""
            return (
              <article
                key={`${feat.title}-${idx}`}
                data-reveal=""
                style={{ ["--reveal-index" as string]: idx }}
                className={`${spanLast} px-7 sm:px-10 pt-12 pb-10 min-h-[380px] sm:min-h-[440px] flex flex-col justify-between text-center overflow-hidden ${
                  isDark
                    ? "bg-site-ink text-white"
                    : "bg-site-surface text-site-ink"
                }`}
              >
                <div className="space-y-2.5 max-w-md mx-auto">
                  {feat.badge.trim() && (
                    <div
                      className={`text-[13.5px] ${
                        isDark ? "text-white/65" : "text-site-muted"
                      }`}
                    >
                      {feat.badge}
                    </div>
                  )}
                  <h3 className="text-[26px] sm:text-[30px] font-semibold tracking-[-0.02em] leading-[1.18]">
                    {feat.title}
                  </h3>
                  <p
                    className={`text-[15.5px] leading-[1.6] ${
                      isDark ? "text-white/70" : "text-site-muted"
                    }`}
                  >
                    {feat.description}
                  </p>
                </div>

                <div className="pt-10 flex items-end justify-center">
                  <FeatureMediaOrGlyph
                    feat={feat}
                    glyphClassName="text-[76px] sm:text-[96px] font-semibold tracking-[-0.04em] leading-none select-none"
                    imgClassName="w-full max-w-[440px] max-h-[240px] object-contain rounded-[12px]"
                  />
                </div>
              </article>
            )
          })}
        </div>
      </section>
    )
  }

  // ---------- 6. columns-4（斜幅 slant：4 栏左侧细线分隔） ----------
  if (variant === "columns-4") {
    return (
      <section id="features" className="py-16 sm:py-24">
        <div className="site-wrap space-y-10">
          <div className="max-w-xl space-y-2">
            <h2 className="site-h2 text-site-ink">核心能力</h2>
          </div>

          <div
            className={`grid gap-8 ${
              isFew
                ? "grid-cols-1 max-w-2xl"
                : items.length === 3
                  ? "grid-cols-1 md:grid-cols-3"
                  : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4"
            }`}
          >
            {items.map((feat, idx) => (
              <article
                key={`${feat.title}-${idx}`}
                data-reveal=""
                style={{ ["--reveal-index" as string]: idx }}
                className="border-l border-site-line pl-5 space-y-2.5"
              >
                {feat.badge.trim() && (
                  <div className="text-[13px] font-semibold text-site-muted">
                    {feat.badge}
                  </div>
                )}
                <h3 className="text-[17px] font-semibold leading-[1.45] text-site-ink">
                  {feat.title}
                </h3>
                <p className="text-[14.5px] leading-[1.65] text-site-muted">
                  {feat.description}
                </p>
                {feat.image_url.trim() && (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={feat.image_url}
                    alt={feat.title}
                    className="pt-2 w-full aspect-[4/3] object-contain rounded-[6px]"
                  />
                )}
              </article>
            ))}
          </div>
        </div>
      </section>
    )
  }

  // ---------- 7. icon-cards-2x2（便签 notes：线描图标柔和卡片） ----------
  if (variant === "icon-cards-2x2") {
    return (
      <section id="features" className="py-16 sm:py-24">
        <div className="site-wrap space-y-10">
          <div className="text-center max-w-xl mx-auto space-y-2">
            <h2 className="site-h2 text-site-ink">主要功能</h2>
          </div>

          <div
            className={`grid gap-4 ${
              isFew ? "grid-cols-1 max-w-2xl mx-auto" : "grid-cols-1 md:grid-cols-2"
            }`}
          >
            {items.map((feat, idx) => {
              const spanLast =
                items.length === 3 && idx === 2 ? "md:col-span-2" : ""
              return (
                <article
                  key={`${feat.title}-${idx}`}
                  data-reveal=""
                  style={{ ["--reveal-index" as string]: idx }}
                  className={`${spanLast} rounded-site-card border border-site-line bg-site-bg p-6 sm:p-7 shadow-[0_4px_18px_rgba(0,0,0,0.03)] transition-transform duration-200 hover:-translate-y-0.5 flex flex-col sm:flex-row gap-4 items-start`}
                >
                  {feat.image_url.trim() ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={feat.image_url}
                      alt={feat.title}
                      className="h-14 w-14 rounded-[10px] object-cover border border-site-line shrink-0"
                    />
                  ) : (
                    <NotesLineIcon index={idx} />
                  )}
                  <div className="space-y-1.5 min-w-0">
                    {feat.badge.trim() && (
                      <div className="text-[13px] font-semibold text-site-accent">
                        {feat.badge}
                      </div>
                    )}
                    <h3 className="text-[18.5px] font-semibold leading-[1.4] text-site-ink">
                      {feat.title}
                    </h3>
                    <p className="text-[14.5px] leading-[1.65] text-site-muted">
                      {feat.description}
                    </p>
                  </div>
                </article>
              )
            })}
          </div>
        </div>
      </section>
    )
  }

  // ---------- 8. square-cards-4（圆角 round：4 张方卡） ----------
  if (variant === "square-cards-4") {
    return (
      <section id="features" className="py-12 sm:py-16">
        <div className="site-wrap space-y-6">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="text-[22px] font-semibold text-site-ink">
              主要功能
            </h2>
            {product.pricing_enabled && (
              <Link
                href={pricingHref}
                className="text-[14px] font-semibold text-site-ink hover:underline"
              >
                查看定价 ›
              </Link>
            )}
          </div>

          <div
            className={`grid gap-6 ${
              isFew
                ? "grid-cols-1 sm:grid-cols-2 max-w-2xl"
                : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4"
            }`}
          >
            {items.map((feat, idx) => (
              <article
                key={`${feat.title}-${idx}`}
                data-reveal=""
                style={{ ["--reveal-index" as string]: idx }}
                className="group space-y-3"
              >
                <div className="relative aspect-square rounded-[14px] bg-site-surface overflow-hidden flex items-center justify-center p-4 transition-transform duration-200 group-hover:-translate-y-0.5">
                  {feat.badge.trim() && (
                    <span className="absolute top-3 left-3 z-10 rounded-full bg-site-bg text-site-ink px-2.5 py-0.5 text-[12px] font-semibold shadow-xs">
                      {feat.badge}
                    </span>
                  )}
                  <FeatureMediaOrGlyph
                    feat={feat}
                    glyphClassName="text-[40px] font-semibold tracking-[-0.03em] text-site-ink select-none"
                    imgClassName="w-full h-full object-contain rounded-[8px]"
                  />
                </div>
                <div className="space-y-1">
                  <h3 className="text-[15.5px] font-semibold text-site-ink leading-snug">
                    {feat.title}
                  </h3>
                  <p className="text-[14px] leading-[1.6] text-site-muted">
                    {feat.description}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>
    )
  }

  // ---------- 9. bento（暗格 slate：3 列大小格 2+1 / 1+2 拼排） ----------
  if (variant === "bento") {
    return (
      <section id="features" className="py-16 sm:py-24">
        <div className="site-wrap space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-end">
            <h2 className="site-h2 text-site-ink">核心设计</h2>
            <p className="text-[15px] text-site-muted">{product.summary}</p>
          </div>

          <div
            className={`grid gap-3 ${
              items.length === 1
                ? "grid-cols-1 max-w-3xl"
                : items.length === 2
                  ? "grid-cols-1 md:grid-cols-2"
                  : "grid-cols-1 md:grid-cols-3"
            }`}
          >
            {items.map((feat, idx) => {
              const isWide =
                !isFew &&
                ((items.length === 4 && (idx === 0 || idx === 3)) ||
                  (items.length === 3 && idx === 0))
              return (
                <article
                  key={`${feat.title}-${idx}`}
                  data-reveal=""
                  style={{ ["--reveal-index" as string]: idx }}
                  className={`${
                    isWide ? "md:col-span-2" : ""
                  } rounded-site-card border border-site-line hover:border-site-muted/50 bg-site-surface p-7 min-h-[240px] flex flex-col justify-between gap-6 transition-colors`}
                >
                  <div className="space-y-2">
                    {feat.badge.trim() && (
                      <div className="text-[13px] text-site-muted">
                        {feat.badge}
                      </div>
                    )}
                    <h3 className="text-[20px] font-medium tracking-[-0.01em] text-site-ink">
                      {feat.title}
                    </h3>
                    <p className="text-[14.5px] leading-[1.65] text-site-muted max-w-xl">
                      {feat.description}
                    </p>
                  </div>

                  <div>
                    <FeatureMediaOrGlyph
                      feat={feat}
                      glyphClassName="text-[48px] font-semibold tracking-[-0.04em] leading-none text-site-ink/80 select-none"
                      imgClassName="w-full max-h-[200px] object-contain rounded-[8px] border border-site-line bg-site-bg"
                    />
                  </div>
                </article>
              )
            })}
          </div>
        </div>
      </section>
    )
  }

  // ---------- 10. shelf（唱片 vinyl：专辑方卡架） ----------
  if (variant === "shelf") {
    return (
      <section id="features" className="py-12 sm:py-16">
        <div className="site-wrap space-y-6">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="text-[24px] font-bold text-site-ink">核心功能</h2>
            {product.pricing_enabled && (
              <Link
                href={pricingHref}
                className="text-[14px] font-bold text-site-muted hover:text-site-ink"
              >
                查看定价
              </Link>
            )}
          </div>

          <div
            className={`grid gap-4 sm:gap-5 ${
              isFew
                ? "grid-cols-1 sm:grid-cols-2 max-w-2xl"
                : "grid-cols-2 lg:grid-cols-4"
            }`}
          >
            {items.map((feat, idx) => (
              <article
                key={`${feat.title}-${idx}`}
                data-reveal=""
                style={{ ["--reveal-index" as string]: idx }}
                className="group rounded-site-card bg-site-surface hover:bg-site-surface-2 p-3.5 sm:p-4 transition-colors space-y-3"
              >
                <div className="aspect-square rounded-[6px] bg-site-surface-2 overflow-hidden flex items-center justify-center shadow-[0_8px_24px_rgba(0,0,0,0.45)] transition-transform duration-200 group-hover:-translate-y-1">
                  <FeatureMediaOrGlyph
                    feat={feat}
                    glyphClassName="text-[36px] sm:text-[42px] font-bold tracking-[-0.03em] text-site-ink select-none"
                    imgClassName="w-full h-full object-cover object-center"
                  />
                </div>
                <div className="space-y-1">
                  {feat.badge.trim() && (
                    <div className="text-[12px] font-bold text-site-accent">
                      {feat.badge}
                    </div>
                  )}
                  <h3 className="text-[15.5px] font-bold text-site-ink leading-snug">
                    {feat.title}
                  </h3>
                  <p className="text-[13.5px] leading-[1.6] text-site-muted">
                    {feat.description}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>
    )
  }

  // ---------- 11. cells-2x2（网格 mesh：共用边线格子 + 角标十字） ----------
  return (
    <section id="features" className="border-b border-site-line">
      <div className="border-b border-site-line p-7 sm:p-10">
        <h2 className="site-h2 text-site-ink">核心能力</h2>
      </div>
      <div
        className={`relative grid ${
          isFew ? "grid-cols-1 divide-y" : "grid-cols-1 md:grid-cols-2"
        } divide-site-line`}
      >
        {items.map((feat, idx) => {
          const spanLast = items.length === 3 && idx === 2 ? "md:col-span-2" : ""
          const cellBorder = !isFew
            ? `${idx >= 2 ? "border-t border-site-line" : ""} ${
                idx % 2 === 1 ? "md:border-l border-site-line" : ""
              } ${idx === 1 ? "border-t md:border-t-0 border-site-line" : ""}`
            : ""
          return (
            <article
              key={`${feat.title}-${idx}`}
              data-reveal=""
              style={{ ["--reveal-index" as string]: idx }}
              className={`${spanLast} ${cellBorder} p-7 sm:p-10 flex flex-col justify-between gap-8`}
            >
              <div className="space-y-2">
                {feat.badge.trim() && (
                  <div className="text-[13px] text-site-muted">{feat.badge}</div>
                )}
                <h3 className="text-[20px] font-semibold tracking-[-0.02em] text-site-ink">
                  {feat.title}
                </h3>
                <p className="text-[15px] leading-[1.65] text-site-muted">
                  {feat.description}
                </p>
              </div>
              <div>
                <FeatureMediaOrGlyph
                  feat={feat}
                  glyphClassName="text-[52px] sm:text-[60px] font-semibold tracking-[-0.05em] leading-none text-site-ink select-none"
                  imgClassName="w-full max-h-[200px] object-contain border border-site-line bg-site-surface"
                />
              </div>
            </article>
          )
        })}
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
      </div>
    </section>
  )
}
