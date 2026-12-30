/**
 * 独立产品官网根布局（/sites/[slug]，子域名请求由 proxy.ts 透明重写至此）
 *
 * 职责说明：
 * 1. 引入独立作用域的 `../site-themes.css`，只在 `[data-site-theme]` 内生效，不影响主站；
 * 2. 仅放行已公开且 `site_enabled === true` 的产品，否则返回 404；
 * 3. 解析生效风格（支持预览模式 `?preview_theme=<id>`），输出独立 `<title>`、canonical 与 `themeColor`。
 */

import "../site-themes.css"
import type { Metadata, Viewport } from "next"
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
  resolveActiveSiteTheme,
} from "@/lib/product-site-server"
import { getSiteThemeColor } from "@/lib/site-themes"
import { ProductSiteShell } from "@/components/product-site/product-site-shell"

export const dynamic = "force-dynamic"

interface ProductSiteLayoutProps {
  params: Promise<{ slug: string }>
  children: ReactNode
}

export async function generateViewport({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Viewport> {
  const { slug } = await params
  const [product, ctx] = await Promise.all([
    loadEnabledSiteProduct(slug),
    getSiteRequestContext(slug),
  ])
  if (!product) return {}
  const siteCfg = normalizeProductSiteConfig(product.site_config)
  const theme = resolveActiveSiteTheme(siteCfg, ctx)
  return {
    themeColor: getSiteThemeColor(theme),
  }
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
    ...(siteCfg.logo_url
      ? {
          icons: {
            icon: siteCfg.logo_url,
            apple: siteCfg.logo_url,
          },
        }
      : {}),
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
  const activeTheme = resolveActiveSiteTheme(siteConfig, ctx)

  return (
    <ProductSiteShell
      product={product}
      siteConfig={siteConfig}
      theme={activeTheme}
      docCount={docs.length}
      basePath={ctx.basePath}
      isSubdomain={ctx.isSubdomain}
      previewTheme={ctx.previewTheme}
    >
      {children}
    </ProductSiteShell>
  )
}
