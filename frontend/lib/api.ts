/**
 * Rust Axum 后端唯一 API 请求封装
 *
 * 数据流说明：
 * 1. 浏览器端请求走相对路径 `/api/v1/...`，由运行期 Route Handler (`app/api/[...path]/route.ts`)
 *    实时读取 `BACKEND_URL` 同源反代到后端，并附带 `credentials: "include"` 透传 `HttpOnly` Cookie；
 * 2. 服务端组件（SSR）渲染时直接读取服务端环境变量 `BACKEND_URL`（默认 127.0.0.1:8080）
 *    向后端拉取公开只读数据，避免自循环请求；
 * 3. 所有 4xx/5xx 统一解析后端标准错误体 `{ error: { code, message } }` 并抛出 `ApiError`。
 */

import type {
  AdminProductItem,
  AuthMe,
  Post,
  PostKind,
  Product,
  ProductDetail,
  ProductDoc,
  ProductDocSummary,
  ProductPricingConfig,
  Release,
  SiteProfile,
  SyncGithubResult,
  UpdateProductPricingInput,
  UpdateProfileInput,
  UploadResult,
  UpsertPostInput,
  UpsertProductDocInput,
  UpsertProductInput,
  UpsertReleaseInput,
} from "./types"

export class ApiError extends Error {
  status: number
  code: string

  constructor(status: number, code: string, message: string) {
    super(message)
    this.name = "ApiError"
    this.status = status
    this.code = code
  }
}

function resolveUrl(path: string): string {
  if (typeof window === "undefined") {
    const base = (process.env.BACKEND_URL ?? "http://127.0.0.1:8080").replace(
      /\/+$/,
      ""
    )
    return `${base}${path}`
  }
  return path
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const resolved = resolveUrl(path)
  let serverAuthHeaders: Record<string, string> = {}
  if (typeof window === "undefined") {
    const { getBackendAuthHeaders } = await import("./backend-auth")
    serverAuthHeaders = await getBackendAuthHeaders(resolved)
  }

  const res = await fetch(resolved, {
    ...init,
    credentials: "include",
    cache: "no-store",
    headers: {
      ...(init?.body instanceof FormData
        ? {}
        : { "Content-Type": "application/json" }),
      ...serverAuthHeaders,
      ...(init?.headers ?? {}),
    },
  })

  if (!res.ok) {
    let code = "HTTP_ERROR"
    let message = `请求失败 (${res.status})`
    try {
      const payload = (await res.json()) as {
        error?: { code?: string; message?: string }
      }
      if (payload?.error?.code) code = payload.error.code
      if (payload?.error?.message) message = payload.error.message
    } catch {
      // 非 JSON 错误体沿用默认文案
    }
    throw new ApiError(res.status, code, message)
  }

  return (await res.json()) as T
}

// ---------- 公开只读接口 ----------

export function fetchPublicProfile(): Promise<SiteProfile> {
  return request<SiteProfile>("/api/v1/profile")
}

export function fetchPublicProducts(): Promise<Product[]> {
  return request<Product[]>("/api/v1/products")
}

export function fetchPublicProductBySlug(slug: string): Promise<ProductDetail> {
  return request<ProductDetail>(`/api/v1/products/${encodeURIComponent(slug)}`)
}

export function fetchPublicProductDocs(
  slug: string
): Promise<ProductDocSummary[]> {
  return request<ProductDocSummary[]>(
    `/api/v1/products/${encodeURIComponent(slug)}/docs`
  )
}

export function fetchPublicProductDocBySlug(
  slug: string,
  docSlug: string
): Promise<ProductDoc> {
  return request<ProductDoc>(
    `/api/v1/products/${encodeURIComponent(slug)}/docs/${encodeURIComponent(docSlug)}`
  )
}

export function fetchPublicPosts(params?: {
  kind?: PostKind
  tag?: string
  limit?: number
  offset?: number
}): Promise<Post[]> {
  const sp = new URLSearchParams()
  if (params?.kind) sp.set("kind", params.kind)
  if (params?.tag) sp.set("tag", params.tag)
  if (params?.limit !== undefined) sp.set("limit", String(params.limit))
  if (params?.offset !== undefined) sp.set("offset", String(params.offset))
  const qs = sp.toString()
  return request<Post[]>(`/api/v1/posts${qs ? `?${qs}` : ""}`)
}

export function fetchPublicPostBySlug(slug: string): Promise<Post> {
  return request<Post>(`/api/v1/posts/${encodeURIComponent(slug)}`)
}

// ---------- 认证接口 ----------

export function fetchAuthMe(): Promise<AuthMe> {
  return request<AuthMe>("/api/v1/auth/me")
}

export function postLogout(): Promise<{ ok: boolean }> {
  return request<{ ok: boolean }>("/api/v1/auth/logout", { method: "POST" })
}

// ---------- 管理员接口 ----------

export function updateAdminProfile(
  input: UpdateProfileInput
): Promise<SiteProfile> {
  return request<SiteProfile>("/api/v1/admin/profile", {
    method: "PUT",
    body: JSON.stringify(input),
  })
}

export function fetchAdminProducts(): Promise<AdminProductItem[]> {
  return request<AdminProductItem[]>("/api/v1/admin/products")
}

export function createAdminProduct(
  input: UpsertProductInput
): Promise<Product> {
  return request<Product>("/api/v1/admin/products", {
    method: "POST",
    body: JSON.stringify(input),
  })
}

export function updateAdminProduct(
  id: string,
  input: UpsertProductInput
): Promise<Product> {
  return request<Product>(`/api/v1/admin/products/${id}`, {
    method: "PUT",
    body: JSON.stringify(input),
  })
}

export function deleteAdminProduct(id: string): Promise<{ ok: boolean }> {
  return request<{ ok: boolean }>(`/api/v1/admin/products/${id}`, {
    method: "DELETE",
  })
}

export function fetchAdminReleases(productId: string): Promise<Release[]> {
  return request<Release[]>(`/api/v1/admin/products/${productId}/releases`)
}

export function createAdminRelease(
  productId: string,
  input: UpsertReleaseInput
): Promise<Release> {
  return request<Release>(`/api/v1/admin/products/${productId}/releases`, {
    method: "POST",
    body: JSON.stringify(input),
  })
}

export function deleteAdminRelease(
  productId: string,
  releaseId: string
): Promise<{ ok: boolean }> {
  return request<{ ok: boolean }>(
    `/api/v1/admin/products/${productId}/releases/${releaseId}`,
    { method: "DELETE" }
  )
}

export function syncProductGithubReleases(
  productId: string
): Promise<SyncGithubResult> {
  return request<SyncGithubResult>(
    `/api/v1/admin/products/${productId}/sync-github`,
    { method: "POST" }
  )
}

export function fetchAdminProductPricing(
  productId: string
): Promise<ProductPricingConfig> {
  return request<ProductPricingConfig>(
    `/api/v1/admin/products/${productId}/pricing`
  )
}

export function updateAdminProductPricing(
  productId: string,
  input: UpdateProductPricingInput
): Promise<ProductPricingConfig> {
  return request<ProductPricingConfig>(
    `/api/v1/admin/products/${productId}/pricing`,
    {
      method: "PUT",
      body: JSON.stringify(input),
    }
  )
}

export function fetchAdminProductDocs(productId: string): Promise<ProductDoc[]> {
  return request<ProductDoc[]>(`/api/v1/admin/products/${productId}/docs`)
}

export function createAdminProductDoc(
  productId: string,
  input: UpsertProductDocInput
): Promise<ProductDoc> {
  return request<ProductDoc>(`/api/v1/admin/products/${productId}/docs`, {
    method: "POST",
    body: JSON.stringify(input),
  })
}

export function updateAdminProductDoc(
  productId: string,
  docId: string,
  input: UpsertProductDocInput
): Promise<ProductDoc> {
  return request<ProductDoc>(
    `/api/v1/admin/products/${productId}/docs/${docId}`,
    {
      method: "PUT",
      body: JSON.stringify(input),
    }
  )
}

export function deleteAdminProductDoc(
  productId: string,
  docId: string
): Promise<{ ok: boolean }> {
  return request<{ ok: boolean }>(
    `/api/v1/admin/products/${productId}/docs/${docId}`,
    { method: "DELETE" }
  )
}

export function fetchAdminPosts(kind?: PostKind): Promise<Post[]> {
  const qs = kind ? `?kind=${kind}` : ""
  return request<Post[]>(`/api/v1/admin/posts${qs}`)
}

export function createAdminPost(input: UpsertPostInput): Promise<Post> {
  return request<Post>("/api/v1/admin/posts", {
    method: "POST",
    body: JSON.stringify(input),
  })
}

export function updateAdminPost(
  id: string,
  input: UpsertPostInput
): Promise<Post> {
  return request<Post>(`/api/v1/admin/posts/${id}`, {
    method: "PUT",
    body: JSON.stringify(input),
  })
}

export function deleteAdminPost(id: string): Promise<{ ok: boolean }> {
  return request<{ ok: boolean }>(`/api/v1/admin/posts/${id}`, {
    method: "DELETE",
  })
}

export function uploadAdminAsset(
  file: File,
  folder: "covers" | "posts" | "models" | "payments" | "sites"
): Promise<UploadResult> {
  const fd = new FormData()
  fd.append("folder", folder)
  fd.append("file", file)
  return request<UploadResult>("/api/v1/admin/upload", {
    method: "POST",
    body: fd,
  })
}
