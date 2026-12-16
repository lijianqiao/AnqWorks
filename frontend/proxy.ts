/**
 * Next.js 16 入口请求代理：源站直连防护 + 多产品独立子域名重写 + 标准安全响应头
 *
 * 实现流程：
 * 1. 当环境变量 `ORIGIN_VERIFY_SECRET` 配置后，严格校验请求头 `x-anq-origin-secret`
 *    （使用常量时间比对防计时侧信道），拒绝任何绕过 Cloudflare 直连 Cloud Run `*.run.app` 的请求；
 * 2. 解析 `x-forwarded-host`（回退 `host`），识别 `<slug>.anqworks.cc`（以及本地开发 `<slug>.localhost`）
 *    子域名请求：
 *    - 放行 `/_next/*`、`/api/*` 与静态图标/资源；
 *    - 将子域名上的 `/admin*` 一律重定向回主域管理后台，保证 OAuth 与后台仅存在于主域单一源站；
 *    - 将其余路径透明重写至 `/sites/<slug>...`，并附带内部头 `x-anq-site-mode: subdomain` 供服务端生成干净链接；
 * 3. 为所有响应统一附加基础安全头（防 MIME 嗅探、防点击劫持、收敛 Referrer 与浏览器硬件权限）。
 */
import type { NextRequest } from "next/server"
import { NextResponse } from "next/server"

const ORIGIN_SECRET_HEADER = "x-anq-origin-secret"
const SUBDOMAIN_LABEL_RE = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/
const STATIC_ASSET_RE =
  /\.(?:png|jpe?g|webp|avif|gif|svg|ico|glb|woff2?|css|js|map)$/i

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

function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  }
  return diff === 0
}

function applySecurityHeaders(res: NextResponse): NextResponse {
  res.headers.set("X-Content-Type-Options", "nosniff")
  res.headers.set("X-Frame-Options", "DENY")
  res.headers.set("Referrer-Policy", "strict-origin-when-cross-origin")
  res.headers.set(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=()"
  )
  return res
}

function extractProductSubdomain(
  rawHost: string,
  rootDomain: string
): { slug: string; hostname: string; isLocal: boolean } | null {
  const firstHost = rawHost.split(",")[0]?.trim().toLowerCase() ?? ""
  const hostname = firstHost.replace(/:\d+$/, "")
  if (!hostname) return null

  const prodSuffix = `.${rootDomain}`
  let slug = ""
  let isLocal = false

  if (hostname.endsWith(prodSuffix)) {
    slug = hostname.slice(0, -prodSuffix.length)
  } else if (hostname.endsWith(".localhost")) {
    slug = hostname.slice(0, -".localhost".length)
    isLocal = true
  } else {
    return null
  }

  if (
    !slug ||
    slug.includes(".") ||
    RESERVED_SUBDOMAINS.has(slug) ||
    !SUBDOMAIN_LABEL_RE.test(slug)
  ) {
    return null
  }

  return { slug, hostname, isLocal }
}

function isBypassedPath(pathname: string): boolean {
  if (
    pathname.startsWith("/_next/") ||
    pathname.startsWith("/api/") ||
    pathname === "/favicon.ico" ||
    pathname === "/icon.svg" ||
    pathname === "/logo.svg" ||
    pathname === "/robots.txt" ||
    pathname === "/sitemap.xml"
  ) {
    return true
  }
  return STATIC_ASSET_RE.test(pathname)
}

export function proxy(request: NextRequest) {
  const expectedSecret = process.env.ORIGIN_VERIFY_SECRET?.trim()
  if (expectedSecret) {
    const provided = request.headers.get(ORIGIN_SECRET_HEADER) ?? ""
    if (!provided || !safeEqual(provided, expectedSecret)) {
      return applySecurityHeaders(
        NextResponse.json(
          {
            error: {
              code: "FORBIDDEN",
              message: "Direct origin access is forbidden",
            },
          },
          { status: 403 }
        )
      )
    }
  }

  const rootDomain = (
    process.env.MAIN_DOMAIN?.trim().toLowerCase() || "anqworks.cc"
  ).replace(/^\.+|\.+$/g, "")
  const rawHost =
    request.headers.get("x-forwarded-host") ||
    request.headers.get("host") ||
    ""
  const matched = extractProductSubdomain(rawHost, rootDomain)

  if (matched) {
    const { pathname } = request.nextUrl

    if (isBypassedPath(pathname)) {
      return applySecurityHeaders(NextResponse.next())
    }

    // 后台与登录统一收敛到主域，防止子域名扩大 Cookie / OAuth 暴露面
    if (pathname === "/admin" || pathname.startsWith("/admin/")) {
      const target = matched.isLocal
        ? `http://localhost:${request.nextUrl.port || "3000"}/admin`
        : `https://${rootDomain}/admin`
      return applySecurityHeaders(NextResponse.redirect(target, 302))
    }

    const requestHeaders = new Headers(request.headers)
    requestHeaders.set("x-anq-site-mode", "subdomain")
    requestHeaders.set("x-anq-site-host", matched.hostname)

    const prefix = `/sites/${matched.slug}`
    if (pathname === prefix || pathname.startsWith(`${prefix}/`)) {
      return applySecurityHeaders(
        NextResponse.next({ request: { headers: requestHeaders } })
      )
    }

    const rewriteUrl = request.nextUrl.clone()
    rewriteUrl.pathname = pathname === "/" ? prefix : `${prefix}${pathname}`
    return applySecurityHeaders(
      NextResponse.rewrite(rewriteUrl, { request: { headers: requestHeaders } })
    )
  }

  // 仅在主域 /sites/<slug> 预览模式下透传 ?preview_theme=<id>，正式子域名完全忽略
  const { pathname, searchParams } = request.nextUrl
  if (pathname.startsWith("/sites/")) {
    const previewTheme = searchParams.get("preview_theme")?.trim() ?? ""
    if (previewTheme) {
      const requestHeaders = new Headers(request.headers)
      requestHeaders.set("x-anq-preview-theme", previewTheme)
      return applySecurityHeaders(
        NextResponse.next({ request: { headers: requestHeaders } })
      )
    }
  }

  return applySecurityHeaders(NextResponse.next())
}

export const config = {
  matcher: ["/:path*"],
}
