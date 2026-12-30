/**
 * 独立产品官网可选模块：方案对比（SiteComparison）
 *
 * - 展示「传统方式 vs 本产品」简洁两列对比（最多 8 行），未配置对比行时返回 `null`；
 * - 桌面端采用清晰三列表格，小屏自动折叠为可读性更高的对照卡；
 * - 全量使用 `--site-*` 变量，自动适配 10 套风格与 `classic`。
 */

import type { ProductDetail, ProductSiteConfig } from "@/lib/types"
import type { SiteThemeKey } from "@/lib/site-themes"
import { getProductShortName } from "@/lib/product-site"

interface SiteComparisonProps {
  product: ProductDetail
  siteConfig: ProductSiteConfig
  theme: SiteThemeKey
}

export function SiteComparison({
  product,
  siteConfig,
  theme,
}: SiteComparisonProps) {
  const cmp = siteConfig.comparison
  const rows = cmp.rows
    .filter((r) => r.topic.trim() && (r.baseline.trim() || r.product.trim()))
    .slice(0, 8)

  if (rows.length === 0) return null

  const shortName = getProductShortName(product.name)
  const title = cmp.title.trim() || `为什么选择 ${shortName}`
  const baselineLabel = cmp.baseline_label.trim() || "传统方式"
  const productLabel = cmp.product_label.trim() || shortName

  const tableBlock = (
    <div className="rounded-site-card border border-site-line bg-site-bg overflow-hidden">
      {/* 桌面端三列对比表 */}
      <div className="hidden sm:block overflow-x-auto">
        <table className="w-full border-collapse text-[14.5px]">
          <thead>
            <tr className="border-b border-site-line bg-site-surface/70">
              <th className="py-3.5 px-5 text-left font-medium text-site-muted w-[26%]">
                对比项
              </th>
              <th className="py-3.5 px-5 text-left font-medium text-site-muted w-[37%]">
                {baselineLabel}
              </th>
              <th className="py-3.5 px-5 text-left font-semibold text-site-ink bg-site-surface w-[37%]">
                <span className="inline-flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-site-accent" />
                  <span>{productLabel}</span>
                </span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-site-line">
            {rows.map((row, idx) => (
              <tr key={`${row.topic}-${idx}`}>
                <td className="py-3.5 px-5 font-medium text-site-ink">
                  {row.topic}
                </td>
                <td className="py-3.5 px-5 text-site-muted leading-[1.6]">
                  {row.baseline || "—"}
                </td>
                <td className="py-3.5 px-5 text-site-ink bg-site-surface/45 font-medium leading-[1.6]">
                  {row.product || "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* 移动端堆叠对照卡 */}
      <div className="sm:hidden divide-y divide-site-line">
        {rows.map((row, idx) => (
          <div key={`${row.topic}-${idx}`} className="p-4 space-y-2.5">
            <div className="text-[14px] font-semibold text-site-ink">
              {row.topic}
            </div>
            <div className="grid grid-cols-1 gap-2 text-[13.5px]">
              <div className="rounded-[8px] border border-site-line px-3 py-2 text-site-muted">
                <div className="text-[11px] mb-0.5">{baselineLabel}</div>
                <div>{row.baseline || "—"}</div>
              </div>
              <div className="rounded-[8px] border border-site-accent/40 bg-site-surface px-3 py-2 text-site-ink font-medium">
                <div className="text-[11px] text-site-accent mb-0.5">
                  {productLabel}
                </div>
                <div>{row.product || "—"}</div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )

  if (theme === "mesh") {
    return (
      <section className="relative border-b border-site-line" data-reveal="">
        <div className="border-b border-site-line p-7 sm:p-10">
          <h2 className="site-h2 text-site-ink">{title}</h2>
        </div>
        <div className="p-5 sm:p-8">{tableBlock}</div>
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
      <section className="py-16 sm:py-24" data-reveal="">
        <div className="max-w-[720px] mx-auto px-5 space-y-8">
          <h2 className="font-site-heading text-[28px] font-medium text-center text-site-ink">
            {title}
          </h2>
          {tableBlock}
        </div>
      </section>
    )
  }

  if (theme === "round") {
    return (
      <div className="py-8 border-b border-site-line space-y-5" data-reveal="">
        <h2 className="text-[22px] font-semibold text-site-ink">{title}</h2>
        {tableBlock}
      </div>
    )
  }

  const isCenteredHead =
    theme === "stage" || theme === "notes" || theme === "full" || theme === "cmd"

  return (
    <section
      className={
        theme === "classic"
          ? "py-16 border-b border-site-line"
          : "py-16 sm:py-24"
      }
      data-reveal=""
    >
      <div className="site-wrap max-w-4xl space-y-8">
        <div className={isCenteredHead ? "text-center max-w-xl mx-auto" : ""}>
          <h2 className="site-h2 text-site-ink">{title}</h2>
        </div>
        {tableBlock}
      </div>
    </section>
  )
}
