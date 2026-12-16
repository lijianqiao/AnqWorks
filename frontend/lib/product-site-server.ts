/**
 * 独立产品官网服务端辅助（仅限 Server Components / generateMetadata 使用）
 *
 * 职责说明：
 * 1. 从 Next.js 请求头识别当前访问是「子域名正式访问」还是「主域 `/sites/<slug>` 预览」；
 * 2. 统一拉取已公开且已开启 `site_enabled` 的产品数据，未开启则由上层返回 `notFound()`；
 * 3. 为独立站点生成规范的 canonical URL 与站内前缀 `basePath`。
 */

import { headers } from "next/headers"
import { fetchPublicProductBySlug, fetchPublicProductDocs } from "./api"
import { getProductSiteUrl } from "./product-site"
import type { ProductDetail, ProductDocSummary } from "./types"

export interface SiteRequestContext {
  isSubdomain: boolean
  basePath: string
  canonicalOrigin: string
}

export async function getSiteRequestContext(
  slug: string
): Promise<SiteRequestContext> {
  const hdrs = await headers()
  const isSubdomain = hdrs.get("x-anq-site-mode") === "subdomain"
  return {
    isSubdomain,
    basePath: isSubdomain ? "" : `/sites/${slug}`,
    canonicalOrigin: getProductSiteUrl(slug),
  }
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
