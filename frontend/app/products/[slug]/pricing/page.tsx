/**
 * 通用产品定价路由页（/products/[slug]/pricing）
 *
 * 设计目的：
 * - 所有需要订阅/买断的产品复用此单一动态路由与 `ProductPricingView`，
 *   新增收费产品只需在 `/admin` 启用定价并配置各档价格，零重复代码。
 */
import type { Metadata } from "next"
import { notFound } from "next/navigation"
import {
  fetchPublicProductBySlug,
  fetchPublicProducts,
  fetchPublicProfile,
} from "@/lib/api"
import {
  FALLBACK_PRODUCTS,
  FALLBACK_PROFILE,
  getFallbackProductDetail,
} from "@/lib/fallback-data"
import { TranslucentNav } from "@/components/layout/translucent-nav"
import { MonumentalFooter } from "@/components/layout/monumental-footer"
import { ProductPricingView } from "@/components/pricing/product-pricing-view"

export const dynamic = "force-dynamic"

interface ProductPricingPageProps {
  params: Promise<{ slug: string }>
}

async function loadProduct(slug: string) {
  try {
    return await fetchPublicProductBySlug(slug)
  } catch {
    return getFallbackProductDetail(slug)
  }
}

export async function generateMetadata({
  params,
}: ProductPricingPageProps): Promise<Metadata> {
  const { slug } = await params
  const product = await loadProduct(slug)
  if (!product) {
    return { title: "未找到作品定价" }
  }
  return {
    title: `${product.name} 定价方案`,
    description: `${product.name} 订阅与买断定价方案：${product.summary}`,
    alternates: {
      canonical: `/products/${product.slug}/pricing`,
    },
    openGraph: {
      title: `${product.name} 定价方案 · AnqWorks`,
      description: product.summary,
      url: `/products/${product.slug}/pricing`,
      type: "website",
    },
  }
}

export default async function ProductPricingPage({
  params,
}: ProductPricingPageProps) {
  const { slug } = await params
  const [product, profileRes, productsRes] = await Promise.all([
    loadProduct(slug),
    fetchPublicProfile().catch(() => FALLBACK_PROFILE),
    fetchPublicProducts().catch(() => FALLBACK_PRODUCTS),
  ])

  if (!product) {
    notFound()
  }

  const shortName = product.name.replace(/（.*?）|\(.*?\)/g, "").trim()
  const navCtaHref =
    product.ms_store_url || product.download_url || `/products/${product.slug}`
  const navCtaLabel = product.ms_store_url
    ? "微软商店下载"
    : `下载 ${shortName}`

  return (
    <div className="min-h-screen bg-[#faf9f5] text-[#141413] flex flex-col">
      <TranslucentNav
        primaryCtaHref={navCtaHref}
        primaryCtaLabel={navCtaLabel}
      />

      <main className="flex-1 pt-14 pb-24">
        <ProductPricingView
          product={product}
          paymentMethods={profileRes.payment_methods}
        />
      </main>

      <MonumentalFooter profile={profileRes} products={productsRes} />
    </div>
  )
}
