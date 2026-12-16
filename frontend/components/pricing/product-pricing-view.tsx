/**
 * 抽象产品定价视图（所有开启定价的产品共用，零重复页面代码）
 *
 * 数据流说明：
 * 1. 接收服务端传入的 `ProductDetail`（含该产品启用中的 `pricing_plans` 与 `description_md`）
 *    及 `SiteProfile.payment_methods`（支付宝 / 微信等渠道配置）；
 * 2. 根据启用档位数量（1~4 档）自动适配对称网格列数，并将推荐方案突出为深炭黑卡片；
 * 3. 点击任意方案按钮打开 `CheckoutDialog`，在同一页面下方提供产品详情说明与补充政策。
 */
"use client"

import { useState } from "react"
import Link from "next/link"
import type { PaymentMethodConfig, PricingPlan, ProductDetail } from "@/lib/types"
import {
  formatPriceYuan,
  getPaymentAccentColor,
  normalizePaymentMethods,
} from "@/lib/pricing"
import { MarkdownView } from "@/components/content/markdown-view"
import { MicrosoftStoreIcon } from "@/components/ui/microsoft-store-icon"
import { CheckoutDialog } from "./checkout-dialog"

interface ProductPricingViewProps {
  product: ProductDetail
  paymentMethods: PaymentMethodConfig[]
  /** main = 主站 /products/[slug]/pricing；site = 产品独立官网 /pricing */
  mode?: "main" | "site"
  /** 独立官网模式下的路径前缀（子域名为 ""，站内预览为 "/sites/<slug>"） */
  basePath?: string
}

export function ProductPricingView({
  product,
  paymentMethods,
  mode = "main",
  basePath = "",
}: ProductPricingViewProps) {
  const [selectedPlan, setSelectedPlan] = useState<PricingPlan | null>(null)

  const channels = normalizePaymentMethods(paymentMethods).filter(
    (c) => c.enabled
  )
  const plans = product.pricing_enabled
    ? (product.pricing_plans ?? []).filter((p) => p.is_enabled)
    : []
  const shortName = product.name.replace(/（.*?）|\(.*?\)/g, "").trim()

  const gridClass =
    plans.length >= 4
      ? "grid-cols-1 md:grid-cols-2 xl:grid-cols-4"
      : plans.length === 3
        ? "grid-cols-1 md:grid-cols-3"
        : plans.length === 2
          ? "grid-cols-1 md:grid-cols-2 max-w-3xl"
          : "grid-cols-1 max-w-md"

  return (
    <div className="wrap space-y-14">
      {/* 顶部返回导航与产品定价头 */}
      <div className="space-y-6 pb-10 border-b border-[#e6dfd8]">
        <div className="flex flex-wrap items-center gap-4 tabular-mono text-xs text-[#6c6a64]">
          {mode === "site" ? (
            <>
              <Link href={basePath || "/"} className="editorial-link">
                ← 返回 {shortName} 首页
              </Link>
              {Boolean(product.privacy_policy_md?.trim()) && (
                <>
                  <span aria-hidden="true">/</span>
                  <Link
                    href={`${basePath}/privacy`}
                    className="hover:text-[#141413] transition-colors"
                  >
                    隐私策略
                  </Link>
                </>
              )}
            </>
          ) : (
            <>
              <Link href={`/products/${product.slug}`} className="editorial-link">
                ← 返回 {shortName} 详情
              </Link>
              <span aria-hidden="true">/</span>
              <Link
                href="/#products"
                className="hover:text-[#141413] transition-colors"
              >
                作品矩阵
              </Link>
              {Boolean(product.privacy_policy_md?.trim()) && (
                <>
                  <span aria-hidden="true">/</span>
                  <Link
                    href={`/products/${product.slug}/privacy`}
                    className="hover:text-[#141413] transition-colors"
                  >
                    隐私策略
                  </Link>
                </>
              )}
            </>
          )}
        </div>

        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-4 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2.5 tabular-mono text-xs">
              <span className="uppercase tracking-[0.08em] text-[#cc785c]">
                PRICING · {shortName}
              </span>
              {product.latest_version && (
                <span className="px-2.5 py-0.5 rounded-full bg-[#efe9de] text-[#6c6a64]">
                  {product.latest_version}
                </span>
              )}
            </div>

            <h1 className="display-xl text-[#141413]">
              {product.name} 定价方案
            </h1>
            <p className="text-[16.5px] leading-[1.68] text-[#3d3d3a]">
              {product.summary}
            </p>
          </div>

          {channels.length > 0 && plans.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <span className="text-xs text-[#6c6a64]">支持支付</span>
              {channels.map((ch) => (
                <span
                  key={ch.id}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#e6dfd8] bg-[#f5f0e8] px-3 py-1 text-xs font-medium text-[#141413]"
                >
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ backgroundColor: getPaymentAccentColor(ch.id) }}
                  />
                  {ch.name}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* 方案卡片网格 */}
      {plans.length === 0 ? (
        <div className="rounded-[12px] border border-[#e6dfd8] bg-[#efe9de] p-8 sm:p-10 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <p className="caption-upper text-[#6c6a64]">OPEN SOURCE / FREE</p>
            <h2 className="display-sm text-[#141413]">
              {product.name} 当前暂未开启付费订阅
            </h2>
            <p className="text-sm leading-relaxed text-[#3d3d3a]">
              你可以直接查看完整产品说明、更新日志或前往 GitHub 获取发行版。
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link
              href={`/products/${product.slug}`}
              className="press-btn h-10 px-5 rounded-[8px] bg-[#181715] text-[#faf9f5] inline-flex items-center text-sm font-medium"
            >
              查看产品详情
            </Link>
            {product.ms_store_url && (
              <a
                href={product.ms_store_url}
                target="_blank"
                rel="noopener noreferrer"
                className="press-btn h-10 px-5 rounded-[8px] bg-[#cc785c] hover:bg-[#a9583e] text-white inline-flex items-center gap-2 text-sm font-medium"
              >
                <MicrosoftStoreIcon size={15} />
                <span>微软商店安装</span>
                <span aria-hidden="true">↗</span>
              </a>
            )}
            {product.download_url && (
              <a
                href={product.download_url}
                target="_blank"
                rel="noopener noreferrer"
                className="press-btn h-10 px-5 rounded-[8px] border border-[#d6cdc4] bg-[#faf9f5] text-[#141413] inline-flex items-center gap-1.5 text-sm font-medium"
              >
                <span>前往下载</span>
                <span aria-hidden="true">↗</span>
              </a>
            )}
          </div>
        </div>
      ) : (
        <section aria-label="定价方案列表" className="space-y-6">
          <div className={`grid gap-5 items-stretch ${gridClass}`}>
            {plans.map((plan) => {
              const recommended = plan.is_recommended
              const priceText = formatPriceYuan(plan.price_cents)
              const originalText =
                plan.original_price_cents !== null &&
                plan.original_price_cents > plan.price_cents
                  ? formatPriceYuan(plan.original_price_cents)
                  : null

              return (
                <article
                  key={plan.id || plan.tier_key}
                  className={`rounded-[12px] p-7 flex flex-col justify-between gap-7 border transition-colors ${
                    recommended
                      ? "bg-[#181715] text-[#faf9f5] border-[#2e2c29]"
                      : "bg-[#efe9de] text-[#141413] border-[#e6dfd8]"
                  }`}
                >
                  <div className="space-y-5">
                    <div className="flex items-center justify-between gap-2">
                      <h2
                        className={`text-[21px] leading-snug ${
                          recommended ? "text-[#faf9f5]" : "text-[#141413]"
                        }`}
                        style={{ fontFamily: "var(--font-display)" }}
                      >
                        {plan.name}
                      </h2>
                      {recommended && (
                        <span className="tabular-mono text-[11px] px-2.5 py-0.5 rounded-full bg-[#cc785c] text-white">
                          推荐
                        </span>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-baseline gap-1.5 tabular-mono">
                        <span
                          className={`text-base ${
                            recommended ? "text-[#b6b1a7]" : "text-[#6c6a64]"
                          }`}
                        >
                          ¥
                        </span>
                        <span className="text-[38px] leading-none font-normal tracking-tight">
                          {priceText}
                        </span>
                        {plan.billing_label && (
                          <span
                            className={`text-xs ${
                              recommended ? "text-[#b6b1a7]" : "text-[#6c6a64]"
                            }`}
                          >
                            {plan.billing_label}
                          </span>
                        )}
                      </div>

                      {originalText && (
                        <div
                          className={`tabular-mono text-xs line-through ${
                            recommended ? "text-[#8e8b82]" : "text-[#8e8b82]"
                          }`}
                        >
                          原价 ¥{originalText}
                        </div>
                      )}
                    </div>

                    {plan.tagline && (
                      <p
                        className={`text-[13.5px] leading-[1.6] ${
                          recommended ? "text-[#d6d2c9]" : "text-[#3d3d3a]"
                        }`}
                      >
                        {plan.tagline}
                      </p>
                    )}

                    {plan.features.length > 0 && (
                      <ul
                        className={`pt-5 border-t space-y-2.5 text-[13.5px] leading-[1.55] ${
                          recommended
                            ? "border-[#2e2c29] text-[#e8e4dc]"
                            : "border-[#e6dfd8] text-[#252523]"
                        }`}
                      >
                        {plan.features.map((feat, idx) => (
                          <li key={idx} className="flex items-start gap-2.5">
                            <span
                              aria-hidden="true"
                              className="mt-1.5 h-1.5 w-1.5 rounded-full bg-[#cc785c] shrink-0"
                            />
                            <span>{feat}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedPlan(plan)}
                    className={`press-btn w-full h-10 rounded-[8px] text-[14px] font-medium cursor-pointer transition-colors ${
                      recommended
                        ? "bg-[#cc785c] hover:bg-[#a9583e] text-white"
                        : "bg-[#181715] hover:bg-[#2a2825] text-[#faf9f5]"
                    }`}
                  >
                    选择 {plan.name}
                  </button>
                </article>
              )
            })}
          </div>

          {product.pricing_note && (
            <div className="rounded-[10px] border border-[#e6dfd8] bg-[#f5f0e8] px-6 py-4 text-[13.5px] leading-[1.7] text-[#3d3d3a]">
              {product.pricing_note}
            </div>
          )}
        </section>
      )}

      {/* 同页产品详情说明（复用产品本体 description_md，后台一处修改处处生效） */}
      {product.description_md && (
        <section className="pt-10 border-t border-[#e6dfd8] grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-4 space-y-3">
            <p className="caption-upper text-[#6c6a64]">PRODUCT DETAILS</p>
            <h2 className="display-sm text-[#141413]">产品详情与规格</h2>
            <div className="flex flex-wrap gap-2 pt-1">
              {product.platforms.map((pf) => (
                <span
                  key={pf}
                  className="tabular-mono text-[11px] px-2.5 py-0.5 rounded-full border border-[#e6dfd8] bg-[#f5f0e8] text-[#6c6a64]"
                >
                  {pf}
                </span>
              ))}
            </div>
          </div>

          <div className="lg:col-span-8">
            <MarkdownView content={product.description_md} />
          </div>
        </section>
      )}

      <CheckoutDialog
        product={product}
        plan={selectedPlan}
        paymentMethods={channels}
        onClose={() => setSelectedPlan(null)}
      />
    </div>
  )
}
