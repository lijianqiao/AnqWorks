/**
 * 独立文章与随笔阅读页（/posts/[slug]）
 *
 * 用途：
 * - 供直链分享与搜索引擎索引，采用克制的瑞士编辑排版与高可读行宽（max-w-3xl）；
 * - 严格适配 Next.js 16 异步 `params: Promise<{ slug: string }>` 约定。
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
    openGraph: {
      title: `${post.title} · AnqWorks`,
      description: post.summary || post.content_md.slice(0, 140),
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

  return (
    <div className="min-h-screen bg-[#F5F5F2] text-[#0A5D3A] flex flex-col">
      <TranslucentNav
        primaryCtaHref={flagship?.download_url || "/#sandbox"}
        primaryCtaLabel={flagship ? `下载 ${flagship.name}` : "浏览作品"}
      />

      <main className="flex-1 pt-28 pb-24">
        <article className="wrap">
          <div className="max-w-3xl mx-auto space-y-8">
            <Link
              href="/#writing"
              className="u-link tabular-mono text-xs font-semibold text-[#5C7469] hover:text-[#0A5D3A]"
            >
              ← 返回文章与随笔
            </Link>

            <header className="space-y-4 pb-8 border-b border-[#0A5D3A]/16">
              <div className="flex flex-wrap items-center gap-2.5 tabular-mono text-xs">
                <span className="px-2.5 py-0.5 rounded bg-[#E1F45B] text-[#0A5D3A] font-bold uppercase">
                  {post.kind}
                </span>
                <time className="text-[#5C7469]">{publishedDate}</time>
                {post.tags.map((tag) => (
                  <span key={tag} className="text-[#5C7469]">
                    #{tag}
                  </span>
                ))}
              </div>

              <h1 className="text-[clamp(2rem,4.4vw,3.1rem)] font-bold leading-[1.12] tracking-[-0.035em] text-[#0A5D3A]">
                {post.title}
              </h1>

              {post.summary && (
                <p className="text-base sm:text-[17px] leading-relaxed text-[#5C7469]">
                  {post.summary}
                </p>
              )}
            </header>

            <MarkdownView content={post.content_md} />

            <div className="pt-10 border-t border-[#0A5D3A]/14 flex items-center justify-between text-xs tabular-mono text-[#5C7469]">
              <span>AUTHOR · {profileRes.display_name}</span>
              <Link href="/" className="u-link text-[#0A5D3A]">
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
