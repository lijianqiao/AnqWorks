/**
 * 动态 sitemap.xml 生成器（按 Host 隔离主站与独立产品子域名）
 *
 * 实现说明：
 * 1. 主域 `anqworks.cc` 输出首页、已公开作品详情/定价/隐私页与已发布文章/随笔（不包含 `/sites/` 预览和 `/admin`）；
 * 2. 独立产品子域名 `<slug>.anqworks.cc` 仅输出该产品的官网 URL（首页、changelog、pricing、privacy、terms、已发布 docs），
 *    与主域彻底隔离不串链；
 * 3. 全程捕获后端异常并兜底，避免后端冷启动时返回 5xx 错误。
 */

import type { MetadataRoute } from "next"
import { headers } from "next/headers"
import {
  fetchPublicPosts,
  fetchPublicProductBySlug,
  fetchPublicProductDocs,
  fetchPublicProducts,
} from "@/lib/api"
import { FALLBACK_POSTS, FALLBACK_PRODUCTS } from "@/lib/fallback-data"
import {
  MAIN_SITE_DOMAIN,
  MAIN_SITE_ORIGIN,
  normalizeProductSiteConfig,
} from "@/lib/product-site"

export const dynamic = "force-dynamic"

const SUBDOMAIN_LABEL_RE = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/
const RESERVED_SUBDOMAINS = new Set([
  "www",
  "api",
  "admin",
  "mail",
  "static",
  "cdn",
  "app",
  "sites",
  "anqworks",
  "localhost",
  "docs",
  "blog",
  "status",
])

function extractSubdomainSlug(rawHost: string): string | null {
  const first = rawHost.split(",")[0]?.trim().toLowerCase() ?? ""
  const hostname = first.replace(/:\d+$/, "")
  const rootDomain = (
    process.env.MAIN_DOMAIN?.trim().toLowerCase() || MAIN_SITE_DOMAIN
  ).replace(/^\.+|\.+$/g, "")
  const suffix = `.${rootDomain}`

  let sub = ""
  if (hostname.endsWith(suffix)) {
    sub = hostname.slice(0, -suffix.length)
  } else if (hostname.endsWith(".localhost")) {
    sub = hostname.slice(0, -".localhost".length)
  } else {
    return null
  }

  if (
    !sub ||
    sub.includes(".") ||
    RESERVED_SUBDOMAINS.has(sub) ||
    !SUBDOMAIN_LABEL_RE.test(sub)
  ) {
    return null
  }
  return sub
}

function safeDate(raw?: string | null): Date | undefined {
  if (!raw) return undefined
  const d = new Date(raw)
  return Number.isNaN(d.getTime()) ? undefined : d
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const hdrs = await headers()
  const rawHost =
    hdrs.get("x-forwarded-host") || hdrs.get("host") || MAIN_SITE_DOMAIN
  const subSlug = extractSubdomainSlug(rawHost)

  // 1. 产品独立子域名模式：只输出该产品官网 URL
  if (subSlug) {
    try {
      const product = await fetchPublicProductBySlug(subSlug)
      if (!product.site_enabled) {
        return []
      }
      const docs = await fetchPublicProductDocs(subSlug).catch(() => [])
      const siteCfg = normalizeProductSiteConfig(product.site_config)
      const origin = `https://${product.slug}.${MAIN_SITE_DOMAIN}`
      const productMod = safeDate(product.updated_at)

      const entries: MetadataRoute.Sitemap = [
        {
          url: origin,
          lastModified: productMod,
          changeFrequency: "weekly",
          priority: 1,
        },
      ]

      if (product.releases.length > 0) {
        entries.push({
          url: `${origin}/changelog`,
          lastModified: safeDate(product.releases[0].release_date) ?? productMod,
          changeFrequency: "weekly",
          priority: 0.7,
        })
      }

      if (product.pricing_enabled) {
        entries.push({
          url: `${origin}/pricing`,
          lastModified: productMod,
          changeFrequency: "monthly",
          priority: 0.8,
        })
      }

      if (product.privacy_policy_md?.trim()) {
        entries.push({
          url: `${origin}/privacy`,
          lastModified:
            safeDate(product.privacy_policy_updated_at) ?? productMod,
          changeFrequency: "yearly",
          priority: 0.3,
        })
      }

      if (siteCfg.terms_md.trim()) {
        entries.push({
          url: `${origin}/terms`,
          lastModified: productMod,
          changeFrequency: "yearly",
          priority: 0.3,
        })
      }

      for (const doc of docs) {
        entries.push({
          url: `${origin}/docs/${doc.slug}`,
          lastModified: safeDate(doc.updated_at) ?? productMod,
          changeFrequency: "weekly",
          priority: 0.8,
        })
      }

      return entries
    } catch {
      return []
    }
  }

  // 2. 主域模式：输出主站首页、作品详情/定价/隐私与文章/随笔
  const [productsRes, postsRes] = await Promise.allSettled([
    fetchPublicProducts(),
    fetchPublicPosts({ limit: 200 }),
  ])

  const products =
    productsRes.status === "fulfilled" && productsRes.value.length > 0
      ? productsRes.value
      : FALLBACK_PRODUCTS
  const posts =
    postsRes.status === "fulfilled" ? postsRes.value : FALLBACK_POSTS

  const entries: MetadataRoute.Sitemap = [
    {
      url: MAIN_SITE_ORIGIN,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 1,
    },
  ]

  for (const product of products) {
    if (!product.is_published) continue
    const mod = safeDate(product.updated_at)
    entries.push({
      url: `${MAIN_SITE_ORIGIN}/products/${product.slug}`,
      lastModified: mod,
      changeFrequency: "weekly",
      priority: 0.8,
    })
    if (product.pricing_enabled) {
      entries.push({
        url: `${MAIN_SITE_ORIGIN}/products/${product.slug}/pricing`,
        lastModified: mod,
        changeFrequency: "monthly",
        priority: 0.7,
      })
    }
    if (product.privacy_policy_md?.trim()) {
      entries.push({
        url: `${MAIN_SITE_ORIGIN}/products/${product.slug}/privacy`,
        lastModified: safeDate(product.privacy_policy_updated_at) ?? mod,
        changeFrequency: "yearly",
        priority: 0.4,
      })
    }
  }

  for (const post of posts) {
    if (!post.is_published) continue
    entries.push({
      url: `${MAIN_SITE_ORIGIN}/posts/${post.slug}`,
      lastModified: safeDate(post.updated_at || post.published_at),
      changeFrequency: post.kind === "article" ? "monthly" : "yearly",
      priority: post.kind === "article" ? 0.7 : 0.5,
    })
  }

  return entries
}
