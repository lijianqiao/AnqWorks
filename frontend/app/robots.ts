/**
 * 动态 robots.txt 生成器（按访问域名输出对应 sitemap 地址）
 *
 * 实现说明：
 * 1. 使用 `force-dynamic` + `headers()` 读取 `x-forwarded-host`（回退 `host`），
 *    同时支持主域 `anqworks.cc` 与独立产品子域名 `<slug>.anqworks.cc`；
 * 2. 屏蔽 `/admin` 与 `/api/`，不屏蔽 `/sites/`（预览页靠 meta `noindex` 退出索引，
 *    若用 robots.txt 拦截反而会导致爬虫看不到 `noindex`）。
 */

import type { MetadataRoute } from "next"
import { headers } from "next/headers"
import { MAIN_SITE_DOMAIN, MAIN_SITE_ORIGIN } from "@/lib/product-site"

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

function resolveOriginFromHost(rawHost: string): string {
  const first = rawHost.split(",")[0]?.trim().toLowerCase() ?? ""
  const hostname = first.replace(/:\d+$/, "")
  const rootDomain = (
    process.env.MAIN_DOMAIN?.trim().toLowerCase() || MAIN_SITE_DOMAIN
  ).replace(/^\.+|\.+$/g, "")
  const suffix = `.${rootDomain}`

  if (hostname.endsWith(suffix)) {
    const sub = hostname.slice(0, -suffix.length)
    if (
      sub &&
      !sub.includes(".") &&
      !RESERVED_SUBDOMAINS.has(sub) &&
      SUBDOMAIN_LABEL_RE.test(sub)
    ) {
      return `https://${sub}.${rootDomain}`
    }
  }

  return MAIN_SITE_ORIGIN
}

export default async function robots(): Promise<MetadataRoute.Robots> {
  const hdrs = await headers()
  const rawHost =
    hdrs.get("x-forwarded-host") || hdrs.get("host") || MAIN_SITE_DOMAIN
  const origin = resolveOriginFromHost(rawHost)

  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/admin", "/api/"],
      },
    ],
    sitemap: `${origin}/sitemap.xml`,
  }
}
