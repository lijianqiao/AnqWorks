/**
 * 独立文章与随笔阅读页（/posts/[slug]，严格对齐 frontend/DESIGN.md v2.0.0）
 *
 * - 暖奶油纸白画布 `#faf9f5`、400 细衬线标题、max-w-3xl 舒适长文行宽；
 * - 适配 Next.js 16 异步 `params: Promise<{ slug: string }>` 约定。
 */
import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import {
  fetchPublicPostBySlug,
  fetchPublicProducts,
  fetchPublicProfile,
} from "@/lib/api"
import {
  FALLBACK_POSTS,
  FALLBACK_PRODUCTS,
  FALLBACK_PROFILE,
} from "@/lib/fallback-data"
import { TranslucentNav } from "@/components/layout/translucent-nav"
import { MonumentalFooter } from "@/components/layout/monumental-footer"
import { MarkdownView } from "@/components/content/markdown-view"

export const dynamic = "force-dynamic"

interface PostPageProps {
  params: Promise<{ slug: string }>
}

async function loadPost(slug: string) {
  try {
    return await fetchPublicPostBySlug(slug)
  } catch {
    return FALLBACK_POSTS.find((p) => p.slug === slug) ?? null
  }
}

export async function generateMetadata({
  params,
}: PostPageProps): Promise<Metadata> {
  const { slug } = await params
  const post = await loadPost(slug)
  if (!post) {
    return { title: "未找到内容" }
  }
  return {
    title: post.title,
    description: post.summary || post.content_md.slice(0, 140),
    alternates: {
      canonical: `/posts/${post.slug}`,
    },
    openGraph: {
      title: `${post.title} · AnqWorks`,
      description: post.summary || post.content_md.slice(0, 140),
      url: `/posts/${post.slug}`,
      type: "article",
    },
  }
}

export default async function PostDetailPage({ params }: PostPageProps) {
  const { slug } = await params
  const [post, profileRes, productsRes] = await Promise.all([
    loadPost(slug),
    fetchPublicProfile().catch(() => FALLBACK_PROFILE),
    fetchPublicProducts().catch(() => FALLBACK_PRODUCTS),
  ])

  if (!post) {
    notFound()
  }

  const publishedDate = (post.published_at || post.created_at).slice(0, 10)
  const flagship = productsRes[0]
  const navCtaName = flagship
    ? flagship.name.replace(/（.*?）|\(.*?\)/g, "").trim()
    : ""

  return (
    <div className="min-h-screen bg-[#faf9f5] text-[#141413] flex flex-col">
      <TranslucentNav
        primaryCtaHref={flagship?.download_url || "/#download"}
        primaryCtaLabel={navCtaName ? `下载 ${navCtaName}` : "下载作品"}
      />

      <main className="flex-1 pt-14 pb-24">
        <article className="wrap">
          <div className="max-w-3xl mx-auto space-y-8">
            <Link
              href="/#writing"
              className="editorial-link tabular-mono text-xs"
            >
              ← 返回文章与随笔
            </Link>

            <header className="space-y-4 pb-8 border-b border-[#e6dfd8]">
              <div className="flex flex-wrap items-center gap-2.5 tabular-mono text-xs">
                <span className="px-2.5 py-0.5 rounded-full bg-[#efe9de] text-[#141413] uppercase">
                  {post.kind}
                </span>
                <time className="text-[#6c6a64]">{publishedDate}</time>
                {post.tags.map((tag) => (
                  <span key={tag} className="text-[#6c6a64]">
                    #{tag}
                  </span>
                ))}
              </div>

              <h1 className="display-lg text-[#141413]">{post.title}</h1>

              {post.summary && (
                <p className="text-[17px] leading-[1.65] text-[#6c6a64]">
                  {post.summary}
                </p>
              )}
            </header>

            <MarkdownView content={post.content_md} />

            <div className="pt-10 border-t border-[#e6dfd8] flex items-center justify-between text-xs tabular-mono text-[#6c6a64]">
              <span>
                AUTHOR ·{" "}
                <a
                  href="https://github.com/lijianqiao"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="editorial-link"
                >
                  {profileRes.display_name || "lijianqiao"}
                </a>
              </span>
              <Link href="/" className="editorial-link">
                回到首页 →
              </Link>
            </div>
          </div>
        </article>
      </main>

      <MonumentalFooter profile={profileRes} products={productsRes} />
    </div>
  )
}
