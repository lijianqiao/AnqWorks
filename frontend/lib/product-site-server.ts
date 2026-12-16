/**
 * 独立产品官网服务端辅助（仅限 Server Components / generateMetadata / generateViewport 使用）
 *
 * 职责说明：
 * 1. 从 Next.js 请求头识别当前访问是「子域名正式访问」还是「主域 `/sites/<slug>` 预览」；
 * 2. 在预览模式下读取可选 `x-anq-preview-theme` 请求头（来自 `?preview_theme=<id>`），正式子域名严格忽略；
 * 3. 统一拉取已公开且已开启 `site_enabled` 的产品数据，未开启则由上层返回 `notFound()`。
 */

import { headers } from "next/headers"
import { fetchPublicProductBySlug, fetchPublicProductDocs } from "./api"
import { getProductSiteUrl } from "./product-site"
import {
  resolveSiteTheme,
  SITE_THEME_IDS,
  type SiteThemeKey,
} from "./site-themes"
import type { ProductDetail, ProductDocSummary, ProductSiteConfig } from "./types"

export interface SiteRequestContext {
  isSubdomain: boolean
  basePath: string
  canonicalOrigin: string
  /** 仅主域预览模式且值为合法风格或 classic 时非空 */
  previewTheme: SiteThemeKey | null
}

export async function getSiteRequestContext(
  slug: string
): Promise<SiteRequestContext> {
  const hdrs = await headers()
  const isSubdomain = hdrs.get("x-anq-site-mode") === "subdomain"
  let previewTheme: SiteThemeKey | null = null

  if (!isSubdomain) {
    const rawPreview = hdrs.get("x-anq-preview-theme")?.trim() ?? ""
    if (rawPreview === "classic") {
      previewTheme = "classic"
    } else if ((SITE_THEME_IDS as readonly string[]).includes(rawPreview)) {
      previewTheme = rawPreview as SiteThemeKey
    }
  }

  return {
    isSubdomain,
    basePath: isSubdomain ? "" : `/sites/${slug}`,
    canonicalOrigin: getProductSiteUrl(slug),
    previewTheme,
  }
}

export function resolveActiveSiteTheme(
  siteConfig: ProductSiteConfig,
  ctx: SiteRequestContext
): SiteThemeKey {
  if (!ctx.isSubdomain && ctx.previewTheme) {
    return ctx.previewTheme
  }
  return resolveSiteTheme(siteConfig.theme)
}

export async function loadEnabledSiteProduct(
  slug: string
): Promise<ProductDetail | null> {
  try {
    const product = await fetchPublicProductBySlug(slug)
    if (!product.site_enabled) {
      return null
    }
    return product
  } catch {
    return null
  }
}

export async function loadSiteDocs(slug: string): Promise<ProductDocSummary[]> {
  try {
    return await fetchPublicProductDocs(slug)
  } catch {
    return []
  }
}
