/**
 * 运行期同源 API 反向代理（/api/[...path]）
 *
 * 为什么不用 next.config.ts 的 rewrites：
 * - `rewrites()` 会在 `next build` 构建 Docker 镜像阶段把 `BACKEND_URL` 写死到 `routes-manifest.json`，
 *   导致部署到 Cloud Run 时运行时注入的环境变量不生效；
 * - 本 Route Handler 在每次请求到达时实时读取 `process.env.BACKEND_URL`，建一次镜像即可在本地、
 *   预发与 Cloud Run 生产无缝切换。
 *
 * 关键细节：
 * 1. `redirect: "manual"`：原样透传后端的 `302`（例如 GitHub OAuth 登录与回调跳转），不让 Node 侧吞掉重定向；
 * 2. 单独通过 `getSetCookie()` 逐条 `append("set-cookie", ...)`，确保 `anq_oauth_state` 与 `anq_session`
 *    等多条 `HttpOnly` Cookie 完整送达浏览器；
 * 3. 过滤 hop-by-hop 请求/响应头及 `content-encoding`（Node fetch 已自动解压响应体），避免浏览器解码报错。
 */
import type { NextRequest } from "next/server"
import { NextResponse } from "next/server"
import { getBackendAuthHeaders } from "@/lib/backend-auth"

export const dynamic = "force-dynamic"
export const runtime = "nodejs"

const STRIPPED_REQUEST_HEADERS = new Set([
  "host",
  "connection",
  "keep-alive",
  "proxy-authenticate",
  "proxy-authorization",
  "te",
  "trailers",
  "transfer-encoding",
  "upgrade",
  "content-length",
  "authorization",
  "x-anq-origin-secret",
])

const STRIPPED_RESPONSE_HEADERS = new Set([
  "connection",
  "keep-alive",
  "proxy-authenticate",
  "proxy-authorization",
  "te",
  "trailers",
  "transfer-encoding",
  "upgrade",
  "content-encoding",
  "content-length",
  "set-cookie",
])

function resolveBackendBase(): string {
  return (process.env.BACKEND_URL ?? "http://127.0.0.1:8080").replace(/\/+$/, "")
}

async function proxyToBackend(req: NextRequest): Promise<Response> {
  const backendBase = resolveBackendBase()
  const targetUrl = `${backendBase}${req.nextUrl.pathname}${req.nextUrl.search}`

  const headers = new Headers()
  req.headers.forEach((value, key) => {
    if (!STRIPPED_REQUEST_HEADERS.has(key.toLowerCase())) {
      headers.set(key, value)
    }
  })

  const incomingHost = req.headers.get("host")
  if (incomingHost && !headers.has("x-forwarded-host")) {
    headers.set("x-forwarded-host", incomingHost)
  }

  try {
    const authHeaders = await getBackendAuthHeaders(backendBase)
    for (const [key, value] of Object.entries(authHeaders)) {
      headers.set(key, value)
    }
  } catch (err) {
    const detail = err instanceof Error ? err.message : "unknown error"
    return NextResponse.json(
      {
        error: {
          code: "BAD_GATEWAY",
          message: `获取后端访问凭证失败 (${detail})`,
        },
      },
      { status: 502 }
    )
  }

  const method = req.method.toUpperCase()
  const body =
    method === "GET" || method === "HEAD" ? undefined : await req.arrayBuffer()

  let upstream: Response
  try {
    upstream = await fetch(targetUrl, {
      method,
      headers,
      body: body && body.byteLength > 0 ? body : undefined,
      redirect: "manual",
      cache: "no-store",
    })
  } catch (err) {
    const detail = err instanceof Error ? err.message : "unknown error"
    return NextResponse.json(
      {
        error: {
          code: "BAD_GATEWAY",
          message: `无法连接后端 API 服务 (${detail})`,
        },
      },
      { status: 502 }
    )
  }

  const resHeaders = new Headers()
  upstream.headers.forEach((value, key) => {
    if (!STRIPPED_RESPONSE_HEADERS.has(key.toLowerCase())) {
      resHeaders.append(key, value)
    }
  })

  // 逐条保留 Set-Cookie，防止 OAuth 回调清旧 Cookie + 写新 Session Cookie 时被合并丢失
  const setCookies =
    typeof upstream.headers.getSetCookie === "function"
      ? upstream.headers.getSetCookie()
      : []
  for (const cookie of setCookies) {
    resHeaders.append("set-cookie", cookie)
  }

  const noBodyStatus =
    upstream.status === 204 ||
    upstream.status === 205 ||
    upstream.status === 304 ||
    method === "HEAD"

  const resBody = noBodyStatus ? null : await upstream.arrayBuffer()
  return new Response(resBody, {
    status: upstream.status,
    statusText: upstream.statusText,
    headers: resHeaders,
  })
}

export const GET = proxyToBackend
export const POST = proxyToBackend
export const PUT = proxyToBackend
export const PATCH = proxyToBackend
export const DELETE = proxyToBackend
export const HEAD = proxyToBackend
export const OPTIONS = proxyToBackend
