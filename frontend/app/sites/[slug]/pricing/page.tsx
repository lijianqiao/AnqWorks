/**
 * 独立产品官网定价页（/pricing，受 `pricing_enabled` 开关控制，复用 `ProductPricingView`）
 */

import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { fetchPublicProfile } from "@/lib/api"
import { FALLBACK_PROFILE } from "@/lib/fallback-data"
import {
  getSiteRequestContext,
  loadEnabledSiteProduct,
} from "@/lib/product-site-server"
import { ProductPricingView } from "@/components/pricing/product-pricing-view"

export const dynamic = "force-dynamic"

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const [product, ctx] = await Promise.all([
    loadEnabledSiteProduct(slug),
    getSiteRequestContext(slug),
  ])
  if (!product || !product.pricing_enabled) return { title: "定价方案" }
  return {
    title: "定价方案",
    description: `${product.name} 订阅与买断定价方案：${product.summary}`,
    alternates: { canonical: `${ctx.canonicalOrigin}/pricing` },
  }
}

export default async function ProductSitePricingPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const [product, profile, ctx] = await Promise.all([
    loadEnabledSiteProduct(slug),
    fetchPublicProfile().catch(() => FALLBACK_PROFILE),
    getSiteRequestContext(slug),
  ])

  if (!product || !product.pricing_enabled) {
    notFound()
  }

  const previewQuery =
    !ctx.isSubdomain && ctx.previewTheme
      ? `?preview_theme=${ctx.previewTheme}`
      : ""

  return (
    <main className="py-12 sm:py-16">
      <ProductPricingView
        product={product}
        paymentMethods={profile.payment_methods}
        mode="site"
        basePath={ctx.basePath}
        previewQuery={previewQuery}
      />
    </main>
  )
}
