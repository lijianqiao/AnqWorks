/**
 * 独立作品详情页（/products/[slug]，严格对齐 frontend/DESIGN.md v2.0.0）
 *
 * 用途：
 * - 供外部直链分享、SEO 索引与查看完整 GitHub Releases 历史版本日志；
 * - 适配 Next.js 16 异步 `params: Promise<{ slug: string }>` 约定。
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
import { MicrosoftStoreIcon } from "@/components/ui/microsoft-store-icon"
import { getProductSiteUrl } from "@/lib/product-site"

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
    alternates: {
      canonical: `/products/${product.slug}`,
    },
    openGraph: {
      title: `${product.name} · AnqWorks`,
      description: product.summary,
      url: `/products/${product.slug}`,
      type: "article",
    },
  }
}

const STATUS_DOT: Record<string, string> = {
  published: "bg-[#24b47e]",
  beta: "bg-[#d4a017]",
  wip: "bg-[#8e8b82]",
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

  const shortName = product.name.replace(/（.*?）|\(.*?\)/g, "").trim()
  const hasPrivacyPolicy = Boolean(product.privacy_policy_md?.trim())
  const primaryNavHref =
    product.ms_store_url || product.download_url || "/#products"
  const primaryNavLabel = product.ms_store_url
    ? "微软商店下载"
    : `下载 ${shortName}`

  return (
    <div className="min-h-screen bg-[#faf9f5] text-[#141413] flex flex-col">
      <TranslucentNav
        primaryCtaHref={primaryNavHref}
        primaryCtaLabel={primaryNavLabel}
      />

      <main className="flex-1 pt-14 pb-24">
        <div className="wrap space-y-14">
          {/* 顶部面包屑与作品主视觉头 */}
          <div className="space-y-6 pb-10 border-b border-[#e6dfd8]">
            <div className="flex flex-wrap items-center gap-4 tabular-mono text-xs text-[#6c6a64]">
              <Link href="/#products" className="editorial-link">
                ← 返回作品矩阵
              </Link>
              {hasPrivacyPolicy && (
                <>
                  <span aria-hidden="true">/</span>
                  <Link
                    href={`/products/${product.slug}/privacy`}
                    className="hover:text-[#141413] transition-colors"
                  >
                    隐私策略
                  </Link>
                </>
              )}
            </div>

            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
              <div className="space-y-4 max-w-2xl">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="inline-flex items-center gap-2 rounded-full bg-[#efe9de] px-3 py-1 text-xs font-medium text-[#141413] uppercase tabular-mono">
                    <span
                      className={`h-[7px] w-[7px] rounded-full ${
                        STATUS_DOT[product.status] ?? "bg-[#8e8b82]"
                      }`}
                    />
                    {product.status}
                  </span>
                  {product.latest_version && (
                    <span className="tabular-mono text-xs font-medium text-[#cc785c]">
                      {product.latest_version}
                    </span>
                  )}
                  {product.platforms.map((pf) => (
                    <span
                      key={pf}
                      className="tabular-mono text-[11px] px-2.5 py-0.5 rounded-full border border-[#e6dfd8] bg-[#f5f0e8] text-[#6c6a64]"
                    >
                      {pf}
                    </span>
                  ))}
                </div>

                <h1 className="display-xl text-[#141413]">{product.name}</h1>
                <p className="text-[17px] leading-[1.65] text-[#252523]">
                  {product.summary}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 shrink-0">
                {product.site_enabled && (
                  <a
                    href={getProductSiteUrl(product.slug)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="press-btn h-10 px-5 rounded-[8px] border border-[#181715] bg-[#faf9f5] hover:bg-[#181715] text-[#141413] hover:text-[#faf9f5] inline-flex items-center gap-1.5 text-[14px] font-medium transition-colors"
                  >
                    <span>访问独立官网</span>
                    <span aria-hidden="true">↗</span>
                  </a>
                )}
                {product.ms_store_url && (
                  <a
                    href={product.ms_store_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`press-btn h-10 px-5 rounded-[8px] inline-flex items-center gap-2 text-[14px] font-medium ${
                      product.download_url
                        ? "bg-[#181715] hover:bg-[#2a2825] text-[#faf9f5]"
                        : "bg-[#cc785c] hover:bg-[#a9583e] text-white"
                    }`}
                  >
                    <MicrosoftStoreIcon size={16} />
                    <span>微软商店安装</span>
                    <span aria-hidden="true">↗</span>
                  </a>
                )}
                {product.pricing_enabled && (
                  <Link
                    href={`/products/${product.slug}/pricing`}
                    className="press-btn h-10 px-5 rounded-[8px] bg-[#181715] hover:bg-[#2a2825] text-[#faf9f5] inline-flex items-center gap-2 text-[14px] font-medium"
                  >
                    <span>查看定价方案</span>
                    <span aria-hidden="true">→</span>
                  </Link>
                )}
                {product.download_url && (
                  <a
                    href={product.download_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="press-btn h-10 px-5 rounded-[8px] bg-[#cc785c] hover:bg-[#a9583e] text-white inline-flex items-center gap-2 text-[14px] font-medium"
                  >
                    <span>GitHub Releases 下载</span>
                    <span aria-hidden="true">↗</span>
                  </a>
                )}
                {product.github_repo && (
                  <a
                    href={`https://github.com/${product.github_repo}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="press-btn h-10 px-5 rounded-[8px] border border-[#e6dfd8] bg-[#faf9f5] hover:bg-[#f5f0e8] text-[#141413] inline-flex items-center gap-1.5 text-[13px] font-medium tabular-mono"
                  >
                    <span>{product.github_repo}</span>
                    <span>↗</span>
                  </a>
                )}
                {hasPrivacyPolicy && (
                  <Link
                    href={`/products/${product.slug}/privacy`}
                    className="press-btn h-10 px-4 rounded-[8px] border border-[#e6dfd8] bg-[#faf9f5] hover:bg-[#f5f0e8] text-[#6c6a64] hover:text-[#141413] inline-flex items-center text-[13px] font-medium"
                  >
                    隐私策略
                  </Link>
                )}
              </div>
            </div>
          </div>

          {/* 12 列内容区：左 7 列详细说明；右 5 列版本日志卡片 */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
            <section className="lg:col-span-7 space-y-6">
              <h2 className="caption-upper text-[#6c6a64]">
                OVERVIEW · 设计与介绍
              </h2>
              <MarkdownView content={product.description_md || product.summary} />
            </section>

            <section className="lg:col-span-5 space-y-5">
              <div className="rounded-[12px] bg-[#efe9de] p-7 space-y-6">
                <div className="flex items-baseline justify-between border-b border-[#e6dfd8] pb-3.5">
                  <h2 className="caption-upper text-[#141413]">
                    RELEASES · 版本日志
                  </h2>
                  <span className="tabular-mono text-xs text-[#6c6a64]">
                    {product.releases.length} 个版本
                  </span>
                </div>

                {product.releases.length === 0 ? (
                  <p className="text-sm text-[#6c6a64]">暂无公开版本记录</p>
                ) : (
                  <div className="space-y-6 divide-y divide-[#e6dfd8]">
                    {product.releases.map((rel, idx) => (
                      <div
                        key={rel.id}
                        className="pt-5 first:pt-0 space-y-2.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-2 tabular-mono text-sm font-medium text-[#141413]">
                            <span
                              className={`h-[7px] w-[7px] rounded-full ${
                                idx === 0 ? "bg-[#cc785c]" : "bg-[#8e8b82]"
                              }`}
                            />
                            {rel.version}
                          </span>
                          <time className="tabular-mono text-xs text-[#6c6a64]">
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
                            className="editorial-link inline-block tabular-mono text-xs"
                          >
                            在 GitHub 查看安装包 ↗
                          </a>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>
          </div>
        </div>
      </main>

      <MonumentalFooter profile={profileRes} products={productsRes} />
    </div>
  )
}
