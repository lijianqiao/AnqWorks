/**
 * 独立产品官网模块 6：定价摘要（SitePricingPreview）
 *
 * 原则：
 * - 当 `pricing_enabled === false` 或没有启用档位或 `variant === "none"` 时严格返回 `null`；
 * - 零写死任何产品价格/档位名，完全读取后台 `product.pricing_plans`（最多取 2 档，优先推荐档）；
 * - 支持 7 种变体：cards-2、compare-table、sticky-card、screen-duo、tracklist、one-liner、cells-2。
 */

import Link from "next/link"
import type { PricingPlan, ProductDetail, ProductSiteConfig } from "@/lib/types"
import type { PricingVariant, SiteThemeKey } from "@/lib/site-themes"
import {
  cleanFeaturePlainText,
  getProductShortName,
  getSiteLink,
  parseFeatureSegments,
  pickPreviewPlans,
  resolvePrimaryCta,
} from "@/lib/product-site"
import { formatPlanDisplayPrice } from "@/lib/pricing"

function FeatureLine({ raw }: { raw: string }) {
  const segs = parseFeatureSegments(raw)
  return (
    <>
      {segs.map((s, i) =>
        s.bold ? (
          <strong key={i} className="font-semibold text-site-ink">
            {s.text}
          </strong>
        ) : (
          <span key={i}>{s.text}</span>
        )
      )}
    </>
  )
}

export interface SitePricingPreviewProps {
  product: ProductDetail
  siteConfig: ProductSiteConfig
  theme: SiteThemeKey
  variant: PricingVariant
  basePath: string
  previewQuery: string
}

function buildFeatureComparisonRows(plans: PricingPlan[]): Array<{
  label: string
  values: boolean[]
}> {
  const seen = new Set<string>()
  const allLabels: string[] = []
  for (const plan of plans) {
    for (const f of plan.features) {
      const clean = cleanFeaturePlainText(f)
      if (clean && !seen.has(clean)) {
        seen.add(clean)
        allLabels.push(clean)
      }
    }
  }
  return allLabels.slice(0, 8).map((label) => ({
    label,
    values: plans.map((p) =>
      p.features.some((f) => cleanFeaturePlainText(f) === label)
    ),
  }))
}

export function SitePricingPreview({
  product,
  siteConfig,
  theme,
  variant,
  basePath,
  previewQuery,
}: SitePricingPreviewProps) {
  if (variant === "none" || !product.pricing_enabled) return null

  const plans = pickPreviewPlans(product)
  if (plans.length === 0) return null

  const shortName = getProductShortName(product.name)
  const pricingHref = `${getSiteLink(basePath, "/pricing")}${previewQuery}`
  const primaryCta = resolvePrimaryCta(product, siteConfig, shortName)
  const highlightPlan = plans.find((p) => p.is_recommended) ?? plans[plans.length - 1]

  // ---------- 1. sticky-card（圆角 round：右侧粘性价格卡） ----------
  if (variant === "sticky-card") {
    return (
      <aside id="pricing" className="lg:sticky lg:top-24" data-reveal="">
        <div className="rounded-[16px] border border-site-line bg-site-bg p-6 shadow-[0_6px_18px_rgba(0,0,0,0.1)] space-y-5">
          <div>
            <div className="text-[24px] font-semibold text-site-ink">
              {formatPlanDisplayPrice(highlightPlan.price_cents, highlightPlan.currency)}{" "}
              <span className="text-[14px] font-normal text-site-muted">
                {highlightPlan.billing_label || highlightPlan.name}
              </span>
            </div>
            {highlightPlan.tagline && (
              <p className="mt-1 text-[13.5px] text-site-muted">
                {highlightPlan.tagline}
              </p>
            )}
          </div>

          {plans.length === 2 && (
            <div className="grid grid-cols-2 border border-site-line rounded-[8px] divide-x divide-site-line text-[12.5px]">
              {plans.map((plan) => (
                <div key={plan.id} className="p-2.5">
                  <div className="text-[10.5px] font-bold text-site-ink truncate">
                    {plan.name}
                  </div>
                  <div className="text-site-muted truncate">
                    {formatPlanDisplayPrice(plan.price_cents, plan.currency)}
                    {plan.billing_label ? ` · ${plan.billing_label}` : ""}
                  </div>
                </div>
              ))}
            </div>
          )}

          {highlightPlan.features.length > 0 && (
            <ul className="space-y-1.5 text-[14px] text-site-muted list-disc pl-5">
              {highlightPlan.features.slice(0, 5).map((f, idx) => (
                <li key={idx}>
                  <FeatureLine raw={f} />
                </li>
              ))}
            </ul>
          )}

          <Link
            href={pricingHref}
            className="press-btn w-full min-h-[46px] px-5 rounded-site-button bg-site-accent text-site-on-accent inline-flex items-center justify-center text-[15px] font-semibold hover:brightness-95"
          >
            查看全部方案
          </Link>

          {product.pricing_note && (
            <p className="text-center text-[12.5px] text-site-muted">
              {product.pricing_note}
            </p>
          )}
        </div>
      </aside>
    )
  }

  // ---------- 2. compare-table（斜幅 slant：对比表） ----------
  if (variant === "compare-table") {
    const rows = buildFeatureComparisonRows(plans)
    return (
      <section id="pricing" className="bg-site-surface py-16 sm:py-24" data-reveal="">
        <div className="site-wrap space-y-8">
          <div className="max-w-xl space-y-2">
            <h2 className="site-h2 text-site-ink">定价方案</h2>
            {product.pricing_note && (
              <p className="text-[15px] text-site-muted">
                {product.pricing_note}
              </p>
            )}
          </div>

          <div className="overflow-x-auto rounded-site-card bg-site-bg border border-site-line shadow-[0_2px_8px_rgba(10,37,64,0.08)]">
            <table className="w-full border-collapse text-[14.5px]">
              <thead>
                <tr className="border-b border-site-line">
                  <th className="p-4 sm:p-5 text-left font-medium text-site-muted">
                    功能权益
                  </th>
                  {plans.map((plan) => (
                    <th
                      key={plan.id}
                      className="p-4 sm:p-5 text-center font-medium text-site-muted min-w-[140px]"
                    >
                      <div>{plan.name}</div>
                      <div className="mt-1 text-[28px] font-light text-site-ink">
                        {formatPlanDisplayPrice(plan.price_cents, plan.currency)}
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-site-line">
                {rows.map((row) => (
                  <tr key={row.label}>
                    <td className="p-3.5 sm:px-5 text-site-ink">{row.label}</td>
                    {row.values.map((has, i) => (
                      <td key={i} className="p-3.5 sm:px-5 text-center">
                        {has ? (
                          <span className="font-semibold text-site-ink">✓</span>
                        ) : (
                          <span className="text-site-muted">—</span>
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <td className="p-4 sm:p-5" />
                  {plans.map((plan) => (
                    <td key={plan.id} className="p-4 sm:p-5 text-center">
                      <Link
                        href={pricingHref}
                        className={`press-btn min-h-[40px] px-5 rounded-site-button inline-flex items-center justify-center text-[14px] font-semibold ${
                          plan.is_recommended
                            ? "bg-site-accent text-site-on-accent"
                            : "border border-site-line text-site-ink hover:bg-site-surface"
                        }`}
                      >
                        选择方案
                      </Link>
                    </td>
                  ))}
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      </section>
    )
  }

  // ---------- 3. tracklist（唱片 vinyl：曲目列表对比 + 底部两卡） ----------
  if (variant === "tracklist") {
    const rows = buildFeatureComparisonRows(plans)
    return (
      <section id="pricing" className="py-14 sm:py-20" data-reveal="">
        <div className="site-wrap space-y-8">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="text-[24px] font-bold text-site-ink">方案对比</h2>
            <Link
              href={pricingHref}
              className="text-[14px] font-bold text-site-muted hover:text-site-ink"
            >
              全部方案 →
            </Link>
          </div>

          {rows.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-[14.5px]">
                <thead>
                  <tr className="border-b border-site-line text-[13px] text-site-muted">
                    <th className="hidden sm:table-cell py-2.5 px-3 text-right w-10 font-normal">
                      #
                    </th>
                    <th className="py-2.5 px-3 text-left font-normal">权益</th>
                    {plans.map((plan) => (
                      <th
                        key={plan.id}
                        className="py-2.5 px-3 text-center font-normal min-w-[90px]"
                      >
                        {plan.name}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row, idx) => (
                    <tr
                      key={row.label}
                      className="hover:bg-white/[0.05] transition-colors"
                    >
                      <td className="hidden sm:table-cell py-3.5 px-3 text-right text-site-muted tabular-mono">
                        {idx + 1}
                      </td>
                      <td className="py-3.5 px-3 text-site-ink">{row.label}</td>
                      {row.values.map((has, i) => (
                        <td key={i} className="py-3.5 px-3 text-center">
                          {has ? (
                            <span className="text-site-accent font-bold">✓</span>
                          ) : (
                            <span className="text-site-muted">—</span>
                          )}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {plans.map((plan) => (
              <div
                key={plan.id}
                className="rounded-site-card bg-site-surface-2 p-7 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="text-[13px] font-bold text-site-ink">
                    {plan.name}
                  </div>
                  <div className="mt-1.5 text-[36px] font-bold text-site-ink">
                    {formatPlanDisplayPrice(plan.price_cents, plan.currency)}
                  </div>
                  <p className="mt-1 text-[14px] text-site-muted">
                    {plan.tagline || plan.billing_label}
                  </p>
                </div>
                <Link
                  href={pricingHref}
                  className={`press-btn min-h-[44px] px-6 rounded-site-button inline-flex items-center justify-center text-[14.5px] font-bold w-fit ${
                    plan.is_recommended
                      ? "bg-site-accent text-site-on-accent"
                      : "border border-site-muted/60 text-site-ink hover:border-site-ink"
                  }`}
                >
                  查看方案
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>
    )
  }

  // ---------- 4. screen-duo（整屏 full：满屏两档对比） ----------
  if (variant === "screen-duo") {
    return (
      <section
        id="pricing"
        className="min-h-[640px] bg-site-surface px-5 sm:px-6 py-20 flex flex-col justify-center"
        data-reveal=""
      >
        <div className="site-wrap max-w-4xl space-y-12">
          <div className="text-center space-y-2">
            <h2 className="site-h2 text-site-ink">定价方案</h2>
            {product.pricing_note && (
              <p className="text-[15px] text-site-muted">
                {product.pricing_note}
              </p>
            )}
          </div>

          <div
            className={`grid gap-10 sm:gap-14 ${
              plans.length === 1 ? "grid-cols-1 max-w-md mx-auto" : "grid-cols-1 md:grid-cols-2"
            }`}
          >
            {plans.map((plan) => (
              <div key={plan.id} className="space-y-4">
                <h3 className="text-[17px] font-medium text-site-ink">
                  {plan.name}
                </h3>
                <div className="text-[48px] font-medium tracking-[-0.03em] leading-none text-site-ink">
                  {formatPlanDisplayPrice(plan.price_cents, plan.currency)}
                </div>
                {plan.features.length > 0 && (
                  <ul className="space-y-1.5 text-[14px] text-site-muted list-disc pl-5">
                    {plan.features.slice(0, 5).map((f, i) => (
                      <li key={i}>
                        <FeatureLine raw={f} />
                      </li>
                    ))}
                  </ul>
                )}
                <Link
                  href={pricingHref}
                  className={`press-btn w-full min-h-[44px] px-5 rounded-site-button inline-flex items-center justify-center text-[14px] font-medium ${
                    plan.is_recommended
                      ? "bg-site-accent text-site-on-accent"
                      : "bg-site-bg border border-site-line text-site-ink"
                  }`}
                >
                  查看方案
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>
    )
  }

  // ---------- 5. one-liner（素墨 ink：窄栏一句话定价） ----------
  if (variant === "one-liner") {
    const headline = plans
      .map(
        (p) =>
          `${p.name} ${formatPlanDisplayPrice(p.price_cents, p.currency)}${
            p.billing_label ? `（${p.billing_label}）` : ""
          }`
      )
      .join("。")
    return (
      <section id="pricing" className="py-20 sm:py-28 text-center" data-reveal="">
        <div className="max-w-[640px] mx-auto px-5 space-y-6">
          <h2 className="font-site-heading text-[26px] sm:text-[34px] font-medium leading-[1.45] text-site-ink">
            {headline}
          </h2>
          {highlightPlan.features.length > 0 && (
            <ul className="space-y-1.5 text-[15px] text-site-muted">
              {highlightPlan.features.slice(0, 5).map((f, idx) => (
                <li key={idx}>
                  <FeatureLine raw={f} />
                </li>
              ))}
            </ul>
          )}
          <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
            <Link
              href={pricingHref}
              className="press-btn min-h-[44px] px-6 rounded-site-button bg-site-accent text-site-on-accent inline-flex items-center justify-center text-[14px] font-medium"
            >
              查看定价详情
            </Link>
            {primaryCta && (
              <a
                href={primaryCta.href}
                target="_blank"
                rel="noopener noreferrer"
                className="press-btn min-h-[44px] px-6 rounded-site-button border border-site-line text-site-ink inline-flex items-center justify-center text-[14px] font-medium"
              >
                {primaryCta.label}
              </a>
            )}
          </div>
        </div>
      </section>
    )
  }

  // ---------- 6. cells-2（网格 mesh：共用边线定价格） ----------
  if (variant === "cells-2") {
    return (
      <section id="pricing" className="border-b border-site-line" data-reveal="">
        <div className="border-b border-site-line p-7 sm:p-10">
          <h2 className="site-h2 text-site-ink">定价方案</h2>
          {product.pricing_note && (
            <p className="mt-2 text-[14.5px] text-site-muted">
              {product.pricing_note}
            </p>
          )}
        </div>
        <div
          className={`grid ${
            plans.length === 1 ? "grid-cols-1" : "grid-cols-1 md:grid-cols-2"
          } divide-y md:divide-y-0 md:divide-x divide-site-line`}
        >
          {plans.map((plan) => (
            <div
              key={plan.id}
              className="p-7 sm:p-10 flex flex-col justify-between gap-6"
            >
              <div className="space-y-3">
                <h3 className="text-[16px] font-medium text-site-muted">
                  {plan.name}
                </h3>
                <div className="text-[40px] font-semibold tracking-[-0.03em] text-site-ink">
                  {formatPlanDisplayPrice(plan.price_cents, plan.currency)}
                  {plan.billing_label && (
                    <span className="ml-2 text-[14px] font-normal text-site-muted">
                      {plan.billing_label}
                    </span>
                  )}
                </div>
                <ul className="space-y-2 pt-2 text-[14.5px] text-site-muted">
                  {plan.features.slice(0, 6).map((f, idx) => (
                    <li key={idx} className="flex items-start gap-2.5">
                      <span className="text-site-accent">✓</span>
                      <span>
                        <FeatureLine raw={f} />
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
              <Link
                href={pricingHref}
                className={`press-btn min-h-[44px] px-5 rounded-site-button inline-flex items-center justify-center text-[14px] font-medium w-fit ${
                  plan.is_recommended
                    ? "bg-site-accent text-site-on-accent"
                    : "border border-site-line text-site-ink hover:bg-site-surface"
                }`}
              >
                查看方案详情
              </Link>
            </div>
          ))}
        </div>
      </section>
    )
  }

  // ---------- 7. cards-2（展台 stage / 便签 notes / 暗格 slate / 指令 cmd） ----------
  const isStage = theme === "stage"
  const isNotes = theme === "notes"
  const isDark = theme === "slate" || theme === "cmd"

  return (
    <section
      id="pricing"
      className={isStage ? "bg-site-surface py-16 sm:py-24" : "py-16 sm:py-24"}
      data-reveal=""
    >
      <div className="site-wrap space-y-10">
        <div
          className={
            theme === "slate"
              ? "grid grid-cols-1 md:grid-cols-2 gap-4 items-end"
              : "text-center max-w-xl mx-auto space-y-2"
          }
        >
          <h2 className="site-h2 text-site-ink">定价方案</h2>
          {product.pricing_note && (
            <p className="text-[15px] text-site-muted">{product.pricing_note}</p>
          )}
        </div>

        <div
          className={`grid gap-4 sm:gap-5 max-w-[860px] ${
            theme === "slate" ? "" : "mx-auto"
          } ${plans.length === 1 ? "grid-cols-1 max-w-md" : "grid-cols-1 md:grid-cols-2"}`}
        >
          {plans.map((plan) => (
            <div
              key={plan.id}
              className={`rounded-site-card p-7 sm:p-8 flex flex-col justify-between gap-6 ${
                isStage
                  ? "bg-site-bg text-center"
                  : isNotes
                    ? plan.is_recommended
                      ? "bg-site-bg border-2 border-site-accent shadow-xs"
                      : "bg-site-bg border border-site-line shadow-xs"
                    : plan.is_recommended
                      ? "bg-site-surface-2 border border-site-muted/40"
                      : "bg-site-surface border border-site-line"
              }`}
            >
              <div className="space-y-3">
                <div
                  className={`flex items-center gap-2 ${
                    isStage ? "justify-center" : "justify-between"
                  }`}
                >
                  <h3 className="text-[17px] font-semibold text-site-ink">
                    {plan.name}
                  </h3>
                  {plan.is_recommended && (
                    <span className="text-[12px] px-2.5 py-0.5 rounded-full border border-site-accent/40 text-site-accent">
                      推荐
                    </span>
                  )}
                </div>

                <div className="text-[40px] font-semibold tracking-[-0.03em] leading-none text-site-ink">
                  {formatPlanDisplayPrice(plan.price_cents, plan.currency)}
                </div>
                {plan.billing_label && (
                  <div className="text-[13.5px] text-site-muted">
                    {plan.billing_label}
                  </div>
                )}

                {plan.features.length > 0 && (
                  <ul
                    className={`pt-3 space-y-2 text-[14.5px] text-site-muted text-left ${
                      isStage ? "" : "divide-y divide-site-line/60"
                    }`}
                  >
                    {plan.features.slice(0, 6).map((f, idx) => (
                      <li key={idx} className={isStage ? "" : "pt-2 first:pt-0"}>
                        <FeatureLine raw={f} />
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <Link
                href={pricingHref}
                className={`press-btn min-h-[44px] px-5 rounded-site-button inline-flex items-center justify-center text-[14.5px] font-medium transition-all ${
                  plan.is_recommended
                    ? theme === "cmd"
                      ? "bg-site-ink text-site-bg hover:brightness-90"
                      : "bg-site-accent text-site-on-accent"
                    : "border border-site-line text-site-ink hover:bg-site-surface"
                } ${isDark ? "hover:brightness-110" : "hover:brightness-95"}`}
              >
                查看方案详情
              </Link>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
