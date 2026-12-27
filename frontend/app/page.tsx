/**
 * 前台主叙事首页（Server Component）
 *
 * 数据流：
 * - 在服务端并行请求 Rust Axum 公开只读接口（`/api/v1/profile`、`/api/v1/products`、`/api/v1/posts`）；
 * - 任一请求失败（例如离线构建期）时自动使用 `fallback-data.ts` 兜底，保证首屏完整渲染；
 * - 设置 `dynamic = "force-dynamic"` 确保单人后台更新后刷新前台立即可见最新内容。
 */
import type { Metadata } from "next"
import {
  fetchPublicPosts,
  fetchPublicProducts,
  fetchPublicProfile,
} from "@/lib/api"
import {
  FALLBACK_POSTS,
  FALLBACK_PRODUCTS,
  FALLBACK_PROFILE,
} from "@/lib/fallback-data"
import { HomeClient } from "@/components/home/home-client"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  alternates: {
    canonical: "/",
  },
}

export default async function HomePage() {
  const [profileRes, productsRes, postsRes] = await Promise.allSettled([
    fetchPublicProfile(),
    fetchPublicProducts(),
    fetchPublicPosts({ limit: 100 }),
  ])

  const profile =
    profileRes.status === "fulfilled" ? profileRes.value : FALLBACK_PROFILE
  const products =
    productsRes.status === "fulfilled" && productsRes.value.length > 0
      ? productsRes.value
      : FALLBACK_PRODUCTS
  const posts =
    postsRes.status === "fulfilled" ? postsRes.value : FALLBACK_POSTS

  return <HomeClient profile={profile} products={products} posts={posts} />
}
