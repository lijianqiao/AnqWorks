/**
 * 独立产品官网首页（https://<slug>.anqworks.cc/）
 *
 * 拼装流程：
 * 1. 拉取产品、文档列表与请求上下文，解析当前生效风格（支持预览模式 `?preview_theme=<id>`）；
 * 2. 读取 `SITE_LAYOUTS[theme]` 决定模块顺序与每个模块的布局变体；
 * 3. 模块无数据时返回 `null`，页面自动收敛不留空位；
 * 4. 特殊结构适配：
 *    - `mesh`：整页放入左右细线框内，共享边线；
 *    - `round`：下半页左栏放 stats / faq / changelog，右栏放粘性价格卡（无定价时左栏自动撑满）；
 *    - `full`：无定价时在底部补齐结尾行动区，确保仍有清晰下载收尾。
 */

import { notFound } from "next/navigation"
import {
  buildProductSiteJsonLd,
  normalizeProductSiteConfig,
  pickPreviewPlans,
} from "@/lib/product-site"
import {
  getSiteRequestContext,
  loadEnabledSiteProduct,
  loadSiteDocs,
  resolveActiveSiteTheme,
} from "@/lib/product-site-server"
import { SITE_LAYOUTS, type SiteModuleId } from "@/lib/site-themes"
import { SiteRevealScope } from "@/components/product-site/reveal"
import { SiteHero } from "@/components/product-site/modules/site-hero"
import { SiteVisual } from "@/components/product-site/modules/site-visual"
import { SiteStats } from "@/components/product-site/modules/site-stats"
import { SiteFeatures } from "@/components/product-site/modules/site-features"
import { SiteWorkflow } from "@/components/product-site/modules/site-workflow"
import { SiteComparison } from "@/components/product-site/modules/site-comparison"
import { SiteAbout } from "@/components/product-site/modules/site-about"
import { SitePricingPreview } from "@/components/product-site/modules/site-pricing-preview"
import { SiteReleaseTeaser } from "@/components/product-site/modules/site-release-teaser"
import { SiteFaq } from "@/components/product-site/modules/site-faq"
import { SiteClosing } from "@/components/product-site/modules/site-closing"

export const dynamic = "force-dynamic"

export default async function ProductSiteHomePage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const [product, docs, ctx] = await Promise.all([
    loadEnabledSiteProduct(slug),
    loadSiteDocs(slug),
    getSiteRequestContext(slug),
  ])

  if (!product) {
    notFound()
  }

  const siteConfig = normalizeProductSiteConfig(product.site_config)
  const theme = resolveActiveSiteTheme(siteConfig, ctx)
  const layout = SITE_LAYOUTS[theme]
  const previewQuery =
    !ctx.isSubdomain && ctx.previewTheme
      ? `?preview_theme=${ctx.previewTheme}`
      : ""
  const jsonLdScript = JSON.stringify(
    buildProductSiteJsonLd(product, siteConfig, ctx.canonicalOrigin)
  ).replace(/</g, "\\u003c")

  const jsonLdNode = (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: jsonLdScript }}
    />
  )

  function renderModule(id: SiteModuleId) {
    if (!product) return null
    switch (id) {
      case "hero":
        return (
          <SiteHero
            key="hero"
            product={product}
            siteConfig={siteConfig}
            theme={theme}
            variant={layout.hero}
            basePath={ctx.basePath}
            previewQuery={previewQuery}
            hasDocs={docs.length > 0}
          />
        )
      case "visual":
        return (
          <SiteVisual
            key="visual"
            product={product}
            siteConfig={siteConfig}
            theme={theme}
          />
        )
      case "stats":
        return (
          <SiteStats key="stats" siteConfig={siteConfig} theme={theme} />
        )
      case "features":
        return (
          <SiteFeatures
            key="features"
            product={product}
            siteConfig={siteConfig}
            variant={layout.features}
            basePath={ctx.basePath}
            previewQuery={previewQuery}
            docCount={docs.length}
          />
        )
      case "workflow":
        return (
          <SiteWorkflow
            key="workflow"
            siteConfig={siteConfig}
            theme={theme}
          />
        )
      case "comparison":
        return (
          <SiteComparison
            key="comparison"
            product={product}
            siteConfig={siteConfig}
            theme={theme}
          />
        )
      case "about":
        return (
          <SiteAbout
            key="about"
            product={product}
            docs={docs}
            basePath={ctx.basePath}
            previewQuery={previewQuery}
          />
        )
      case "pricing":
        return (
          <SitePricingPreview
            key="pricing"
            product={product}
            siteConfig={siteConfig}
            theme={theme}
            variant={layout.pricing}
            basePath={ctx.basePath}
            previewQuery={previewQuery}
          />
        )
      case "changelog":
        return (
          <SiteReleaseTeaser
            key="changelog"
            product={product}
            theme={theme}
            basePath={ctx.basePath}
            previewQuery={previewQuery}
          />
        )
      case "faq":
        return (
          <SiteFaq
            key="faq"
            siteConfig={siteConfig}
            theme={theme}
            variant={layout.faq}
          />
        )
      case "cta":
        return (
          <SiteClosing
            key="cta"
            product={product}
            siteConfig={siteConfig}
            theme={theme}
            basePath={ctx.basePath}
            previewQuery={previewQuery}
          />
        )
    }
  }

  // 圆角 round：下半页采用左信息流（数字/流程/对比/FAQ/日志）+ 右固定价格卡（无定价时自动整宽）
  if (theme === "round") {
    const hasPricingCard =
      product.pricing_enabled && pickPreviewPlans(product).length > 0
    const hasLowerLeft =
      siteConfig.stats.some((s) => s.value.trim() || s.label.trim()) ||
      siteConfig.workflow_steps.some(
        (s) => s.title.trim() || s.description.trim()
      ) ||
      siteConfig.comparison.rows.some(
        (r) => r.topic.trim() && (r.baseline.trim() || r.product.trim())
      ) ||
      siteConfig.faqs.some((f) => f.question.trim() && f.answer.trim()) ||
      product.releases.length > 0

    return (
      <SiteRevealScope>
        {jsonLdNode}
        <main className="pb-16">
          {renderModule("hero")}
          {renderModule("visual")}
          {renderModule("features")}
          {(hasLowerLeft || hasPricingCard) && (
            <section className="site-wrap pt-12 mt-8 border-t border-site-line">
              <div
                className={
                  hasPricingCard
                    ? "grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start"
                    : "max-w-3xl"
                }
              >
                <div className={hasPricingCard ? "lg:col-span-7" : ""}>
                  {renderModule("stats")}
                  {renderModule("workflow")}
                  {renderModule("comparison")}
                  {renderModule("faq")}
                  {renderModule("changelog")}
                </div>
                {hasPricingCard && (
                  <div className="lg:col-span-5">{renderModule("pricing")}</div>
                )}
              </div>
            </section>
          )}
        </main>
      </SiteRevealScope>
    )
  }

  // 网格 mesh：整页包裹在左右细线框架内
  if (theme === "mesh") {
    return (
      <SiteRevealScope>
        {jsonLdNode}
        <main className="site-wrap">
          <div className="border-x border-site-line">
            {layout.order.map((id) => renderModule(id))}
          </div>
        </main>
      </SiteRevealScope>
    )
  }

  // 整屏 full：若未开启定价，补充结尾行动屏
  if (theme === "full") {
    const hasPricing =
      product.pricing_enabled && pickPreviewPlans(product).length > 0
    return (
      <SiteRevealScope>
        {jsonLdNode}
        <main>
          {layout.order.map((id) => renderModule(id))}
          {!hasPricing && renderModule("cta")}
        </main>
      </SiteRevealScope>
    )
  }

  return (
    <SiteRevealScope>
      {jsonLdNode}
      <main>{layout.order.map((id) => renderModule(id))}</main>
    </SiteRevealScope>
  )
}
