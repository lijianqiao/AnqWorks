/**
 * 独立作品详情页（/products/[slug]）
 *
 * 用途：
 * - 供外部直链分享、SEO 索引与查看完整 GitHub Releases 历史版本日志；
 * - 严格适配 Next.js 16 异步 `params: Promise<{ slug: string }>` 约定。
 */
import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import {
  fetchPublicProductBySlug,
  fetchPublicProducts,
  fetchPublicProfile,
} from "@/lib/api"
import {
  FALLBACK_PRODUCTS,
  FALLBACK_PROFILE,
  getFallbackProductDetail,
} from "@/lib/fallback-data"
import { TranslucentNav } from "@/components/layout/translucent-nav"
import { MonumentalFooter } from "@/components/layout/monumental-footer"
import { MarkdownView } from "@/components/content/markdown-view"
import { MagneticButton } from "@/components/motion/magnetic-button"

export const dynamic = "force-dynamic"

interface ProductPageProps {
  params: Promise<{ slug: string }>
}

async function loadProduct(slug: string) {
  try {
    return await fetchPublicProductBySlug(slug)
  } catch {
    return getFallbackProductDetail(slug)
  }
}

export async function generateMetadata({
  params,
}: ProductPageProps): Promise<Metadata> {
  const { slug } = await params
  const product = await loadProduct(slug)
  if (!product) {
    return { title: "未找到作品" }
  }
  return {
    title: `${product.name} ${product.latest_version || ""}`.trim(),
    description: product.summary,
    openGraph: {
      title: `${product.name} · AnqWorks`,
      description: product.summary,
      type: "article",
    },
  }
}

export default async function ProductDetailPage({ params }: ProductPageProps) {
  const { slug } = await params
  const [product, profileRes, productsRes] = await Promise.all([
    loadProduct(slug),
    fetchPublicProfile().catch(() => FALLBACK_PROFILE),
    fetchPublicProducts().catch(() => FALLBACK_PRODUCTS),
  ])

  if (!product) {
    notFound()
  }

  return (
    <div className="min-h-screen bg-[#F5F5F2] text-[#0A5D3A] flex flex-col">
      <TranslucentNav
        primaryCtaHref={product.download_url || "/#sandbox"}
        primaryCtaLabel={`下载 ${product.name}`}
      />

      <main className="flex-1 pt-28 pb-24">
        <div className="wrap space-y-14">
          {/* 顶部面包屑与作品主视觉头 */}
          <div className="space-y-6 pb-10 border-b border-[#0A5D3A]/16">
            <Link
              href="/#sandbox"
              className="u-link tabular-mono text-xs font-semibold text-[#5C7469] hover:text-[#0A5D3A]"
            >
              ← 返回作品索引
            </Link>

            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
              <div className="space-y-4 max-w-2xl">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="tabular-mono text-[11px] font-bold uppercase px-2.5 py-0.5 rounded bg-[#E1F45B] text-[#0A5D3A]">
                    {product.status}
                  </span>
                  {product.latest_version && (
                    <span className="tabular-mono text-xs font-bold text-[#FF5A1E]">
                      {product.latest_version}
                    </span>
                  )}
                  {product.platforms.map((pf) => (
                    <span
                      key={pf}
                      className="tabular-mono text-[11px] px-2 py-0.5 rounded border border-[#0A5D3A]/15 text-[#234235]"
                    >
                      {pf}
                    </span>
                  ))}
                </div>

                <h1 className="text-[clamp(2.4rem,5vw,4rem)] font-bold leading-[1.04] tracking-[-0.04em] text-[#0A5D3A]">
                  {product.name}
                </h1>
                <p className="text-base sm:text-lg leading-relaxed text-[#234235]">
                  {product.summary}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 shrink-0">
                {product.download_url && (
                  <MagneticButton
                    href={product.download_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="h-12 px-6 rounded-xl bg-[#FF5A1E] hover:bg-[#E5480E] text-white inline-flex items-center gap-2 text-sm font-semibold"
                  >
                    <span>GitHub Releases 下载</span>
                    <span aria-hidden="true">↗</span>
                  </MagneticButton>
                )}
                {product.github_repo && (
                  <a
                    href={`https://github.com/${product.github_repo}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="press-btn h-12 px-5 rounded-xl border border-[#0A5D3A]/20 bg-white hover:border-[#0A5D3A] text-[#0A5D3A] inline-flex items-center gap-2 text-sm font-medium tabular-mono"
                  >
                    <span>{product.github_repo}</span>
                    <span>↗</span>
                  </a>
                )}
              </div>
            </div>
          </div>

          {/* 12 列内容区：左 7 列详细说明；右 5 列版本日志时间轴 */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
            <section className="lg:col-span-7 space-y-6">
              <h2 className="tabular-mono text-xs font-bold uppercase tracking-[0.1em] text-[#5C7469]">
                OVERVIEW · 设计与介绍
              </h2>
              <MarkdownView content={product.description_md || product.summary} />
            </section>

            <section className="lg:col-span-5 space-y-6">
              <div className="flex items-baseline justify-between border-b border-[#0A5D3A]/16 pb-3">
                <h2 className="tabular-mono text-xs font-bold uppercase tracking-[0.1em] text-[#0A5D3A]">
                  RELEASES · 版本日志
                </h2>
                <span className="tabular-mono text-xs text-[#5C7469]">
                  {product.releases.length} 个版本
                </span>
              </div>

              {product.releases.length === 0 ? (
                <p className="text-sm text-[#5C7469]">暂无公开版本记录</p>
              ) : (
                <div className="space-y-6 border-l border-[#0A5D3A]/18 pl-5">
                  {product.releases.map((rel, idx) => (
                    <div key={rel.id} className="relative space-y-2">
                      <span
                        aria-hidden="true"
                        className={`absolute -left-[25px] top-1.5 h-2.5 w-2.5 rounded-full ${
                          idx === 0 ? "bg-[#FF5A1E]" : "bg-[#0A5D3A]/40"
                        }`}
                      />
                      <div className="flex items-center justify-between gap-2">
                        <span className="tabular-mono text-base font-bold text-[#0A5D3A]">
                          {rel.version}
                        </span>
                        <time className="tabular-mono text-xs text-[#5C7469]">
                          {rel.release_date.slice(0, 10)}
                        </time>
                      </div>
                      {rel.changelog_md && (
                        <MarkdownView
                          content={rel.changelog_md}
                          className="text-sm"
                        />
                      )}
                      {rel.release_url && (
                        <a
                          href={rel.release_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="u-link tabular-mono text-xs font-semibold text-[#FF5A1E]"
                        >
                          在 GitHub 查看安装包 ↗
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>
      </main>

      <MonumentalFooter profile={profileRes} products={productsRes} />
    </div>
  )
}
