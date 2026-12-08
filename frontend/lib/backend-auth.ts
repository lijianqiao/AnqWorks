/**
 * Cloud Run 服务间零信任 OIDC 身份令牌封装（仅服务端使用）
 *
 * 实现流程：
 * 1. 仅当生产环境变量 `BACKEND_IAM_AUTH=true` 时启用（本地开发直接返回空对象，零侵入）；
 * 2. 向 Cloud Run 本机元数据服务（`metadata.google.internal`）按目标 `audience` 换取 Google 签名 OIDC ID Token；
 * 3. 按 `audience` 在进程内缓存令牌并合并并发请求，在过期前 5 分钟自动静默刷新，
 *    使 `anqworks-api` 可彻底关闭公网匿名访问（仅允许携带合法 IAM 令牌的服务调用）。
 */

interface CachedToken {
  token: string
  expiresAtMs: number
}

const tokenCache = new Map<string, CachedToken>()
const inflightRequests = new Map<string, Promise<string>>()

const REFRESH_BUFFER_MS = 5 * 60 * 1000
const FALLBACK_TTL_MS = 45 * 60 * 1000

function parseJwtExpiryMs(jwt: string): number {
  try {
    const parts = jwt.split(".")
    if (parts.length < 2) return Date.now() + FALLBACK_TTL_MS
    const payloadJson = Buffer.from(parts[1], "base64url").toString("utf8")
    const payload = JSON.parse(payloadJson) as { exp?: number }
    if (typeof payload.exp === "number" && Number.isFinite(payload.exp)) {
      return payload.exp * 1000
    }
  } catch {
    // 解码失败时退化为固定 45 分钟缓存
  }
  return Date.now() + FALLBACK_TTL_MS
}

async function fetchMetadataIdentityToken(audience: string): Promise<string> {
  const metadataUrl =
    "http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/identity" +
    `?audience=${encodeURIComponent(audience)}`

  const res = await fetch(metadataUrl, {
    headers: { "Metadata-Flavor": "Google" },
    cache: "no-store",
  })
  if (!res.ok) {
    throw new Error(`获取 Cloud Run OIDC 身份令牌失败 (${res.status})`)
  }
  const token = (await res.text()).trim()
  if (!token) {
    throw new Error("Cloud Run 元数据服务返回空身份令牌")
  }
  tokenCache.set(audience, {
    token,
    expiresAtMs: parseJwtExpiryMs(token),
  })
  return token
}

/**
 * 返回访问后端 `anqworks-api` 所需的 `Authorization` 头。
 * 未开启 `BACKEND_IAM_AUTH=true` 时返回空对象。
 */
export async function getBackendAuthHeaders(
  backendBaseUrl: string
): Promise<Record<string, string>> {
  if (process.env.BACKEND_IAM_AUTH !== "true") {
    return {}
  }

  let audience: string
  try {
    audience = new URL(backendBaseUrl).origin
  } catch {
    return {}
  }

  const cached = tokenCache.get(audience)
  if (cached && Date.now() < cached.expiresAtMs - REFRESH_BUFFER_MS) {
    return { Authorization: `Bearer ${cached.token}` }
  }

  let pending = inflightRequests.get(audience)
  if (!pending) {
    pending = fetchMetadataIdentityToken(audience).finally(() => {
      inflightRequests.delete(audience)
    })
    inflightRequests.set(audience, pending)
  }

  const token = await pending
  return { Authorization: `Bearer ${token}` }
}
