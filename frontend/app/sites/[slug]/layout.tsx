/**
 * 独立产品官网根布局（/sites/[slug]，子域名请求由 proxy.ts 透明重写至此）
 *
 * 职责说明：
 * 1. 仅放行已公开且 `site_enabled === true` 的产品，否则返回 404；
 * 2. 覆盖主站 `<title>` 模板，让独立官网拥有自己的浏览器标签页标题与 canonical SEO；
 * 3. 站内 `/sites/<slug>` 预览访问默认 `noindex`，避免与正式子域名产生重复收录。
 */

import type { Metadata } from "next"
import type { ReactNode } from "react"
import { notFound } from "next/navigation"
import {
  getProductShortName,
  normalizeProductSiteConfig,
} from "@/lib/product-site"
import {
  getSiteRequestContext,
  loadEnabledSiteProduct,
  loadSiteDocs,
} from "@/lib/product-site-server"
import { ProductSiteShell } from "@/components/product-site/product-site-shell"

export const dynamic = "force-dynamic"

interface ProductSiteLayoutProps {
  params: Promise<{ slug: string }>
  children: ReactNode
}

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

  if (!product) {
    return { title: "未找到产品官网" }
  }

  const shortName = getProductShortName(product.name)
  const siteCfg = normalizeProductSiteConfig(product.site_config)

  return {
    title: {
      default: siteCfg.hero_title
        ? `${product.name} — ${siteCfg.hero_title}`
        : product.name,
      template: `%s · ${shortName}`,
    },
    description: siteCfg.hero_subtitle || product.summary,
    alternates: {
      canonical: ctx.canonicalOrigin,
    },
    robots: ctx.isSubdomain
      ? { index: true, follow: true }
      : { index: false, follow: false },
    openGraph: {
      title: product.name,
      description: siteCfg.hero_subtitle || product.summary,
      url: ctx.canonicalOrigin,
      type: "website",
      locale: "zh_CN",
      ...(siteCfg.hero_image_url || product.cover_url
        ? { images: [siteCfg.hero_image_url || product.cover_url] }
        : {}),
    },
  }
}

export default async function ProductSiteLayout({
  params,
  children,
}: ProductSiteLayoutProps) {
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

  return (
    <ProductSiteShell
      product={product}
      siteConfig={siteConfig}
      docCount={docs.length}
      basePath={ctx.basePath}
      isSubdomain={ctx.isSubdomain}
    >
      {children}
    </ProductSiteShell>
  )
}
