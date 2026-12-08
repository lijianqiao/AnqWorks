/**
 * Next.js 16 入口请求代理：源站直连防护 + 标准安全响应头
 *
 * 实现流程：
 * 1. 当环境变量 `ORIGIN_VERIFY_SECRET` 配置后，严格校验请求头 `x-anq-origin-secret`
 *    （使用常量时间比对防计时侧信道），拒绝任何绕过 Cloudflare 直连 Cloud Run `*.run.app` 的请求；
 * 2. 本地开发未设置 `ORIGIN_VERIFY_SECRET` 时自动放行，保持零配置开发体验；
 * 3. 为所有响应统一附加基础安全头（防 MIME 嗅探、防点击劫持、收敛 Referrer 与浏览器硬件权限）。
 */
import type { NextRequest } from "next/server"
import { NextResponse } from "next/server"

const ORIGIN_SECRET_HEADER = "x-anq-origin-secret"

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

  return applySecurityHeaders(NextResponse.next())
}

export const config = {
  matcher: ["/:path*"],
}
