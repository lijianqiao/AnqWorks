/**
 * 通用产品隐私策略路由页（/products/[slug]/privacy）
 *
 * 设计目的：
 * - 所有作品共用此单一动态路由展示独立隐私政策（适用于 Microsoft Store / 应用商店审核直链）；
 * - 隐私策略正文与最后更新日期均由 `/admin` 作品工作区「隐私策略」Tab 维护。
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

export const dynamic = "force-dynamic"

interface ProductPrivacyPageProps {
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
}: ProductPrivacyPageProps): Promise<Metadata> {
  const { slug } = await params
  const product = await loadProduct(slug)
  if (!product) {
    return { title: "未找到作品隐私策略" }
  }
  return {
    title: `${product.name} 隐私策略`,
    description: `${product.name} 隐私策略与用户数据保护说明。`,
    alternates: {
      canonical: `/products/${product.slug}/privacy`,
    },
    openGraph: {
      title: `${product.name} 隐私策略 · AnqWorks`,
      description: `${product.name} 隐私策略与用户数据保护说明。`,
      url: `/products/${product.slug}/privacy`,
      type: "article",
    },
  }
}

export default async function ProductPrivacyPage({
  params,
}: ProductPrivacyPageProps) {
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
  const policyMd = (product.privacy_policy_md ?? "").trim()
  const updatedDate = (
    product.privacy_policy_updated_at || product.updated_at
  ).slice(0, 10)
  const navCtaHref =
    product.ms_store_url || product.download_url || `/products/${product.slug}`
  const navCtaLabel = product.ms_store_url
    ? "微软商店下载"
    : `下载 ${shortName}`

  return (
    <div className="min-h-screen bg-[#faf9f5] text-[#141413] flex flex-col">
      <TranslucentNav
        primaryCtaHref={navCtaHref}
        primaryCtaLabel={navCtaLabel}
      />

      <main className="flex-1 pt-14 pb-24">
        <div className="wrap space-y-12">
          {/* 顶部面包屑与标题区 */}
          <div className="max-w-3xl space-y-6 pb-10 border-b border-[#e6dfd8]">
            <div className="flex flex-wrap items-center gap-3 tabular-mono text-xs text-[#6c6a64]">
              <Link href={`/products/${product.slug}`} className="editorial-link">
                ← 返回 {shortName} 详情
              </Link>
              <span aria-hidden="true">/</span>
              <Link
                href="/#products"
                className="hover:text-[#141413] transition-colors"
              >
                作品矩阵
              </Link>
              {product.pricing_enabled && (
                <>
                  <span aria-hidden="true">/</span>
                  <Link
                    href={`/products/${product.slug}/pricing`}
                    className="hover:text-[#141413] transition-colors"
                  >
                    定价方案
                  </Link>
                </>
              )}
            </div>

            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2.5 tabular-mono text-xs">
                <span className="uppercase tracking-[0.08em] text-[#cc785c]">
                  PRIVACY POLICY · {shortName}
                </span>
                {policyMd && (
                  <span className="px-2.5 py-0.5 rounded-full bg-[#efe9de] text-[#6c6a64]">
                    更新于 {updatedDate}
                  </span>
                )}
              </div>

              <h1 className="display-xl text-[#141413]">
                {product.name} 隐私策略
              </h1>
              {product.summary && (
                <p className="text-[16px] leading-[1.68] text-[#3d3d3a]">
                  {product.summary}
                </p>
              )}
            </div>
          </div>

          {/* 隐私策略正文 */}
          <article className="max-w-3xl space-y-10">
            {policyMd ? (
              <MarkdownView content={policyMd} />
            ) : (
              <div className="rounded-[12px] border border-[#e6dfd8] bg-[#efe9de] p-8 space-y-3">
                <p className="caption-upper text-[#6c6a64]">NO POLICY YET</p>
                <h2 className="display-sm text-[#141413]">
                  {product.name} 暂未发布独立隐私策略
                </h2>
                <p className="text-sm leading-relaxed text-[#3d3d3a]">
                  该作品当前尚未在后台填写隐私策略正文，你可以返回作品详情页了解更多信息。
                </p>
              </div>
            )}

            {/* 底部返回与安装快捷栏 */}
            <div className="pt-8 border-t border-[#e6dfd8] flex flex-wrap items-center justify-between gap-4">
              <Link
                href={`/products/${product.slug}`}
                className="editorial-link tabular-mono text-xs"
              >
                ← 返回 {product.name} 详情页
              </Link>

              <div className="flex flex-wrap items-center gap-2.5">
                {product.ms_store_url && (
                  <a
                    href={product.ms_store_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="press-btn h-9 px-4 rounded-[8px] bg-[#181715] hover:bg-[#2a2825] text-[#faf9f5] inline-flex items-center gap-2 text-xs font-medium"
                  >
                    <MicrosoftStoreIcon size={14} />
                    <span>微软商店安装</span>
                    <span aria-hidden="true">↗</span>
                  </a>
                )}
                {product.download_url && (
                  <a
                    href={product.download_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="press-btn h-9 px-4 rounded-[8px] border border-[#e6dfd8] bg-[#faf9f5] hover:bg-[#f5f0e8] text-[#141413] inline-flex items-center gap-1.5 text-xs font-medium"
                  >
                    <span>下载安装包</span>
                    <span aria-hidden="true">↗</span>
                  </a>
                )}
              </div>
            </div>
          </article>
        </div>
      </main>

      <MonumentalFooter profile={profileRes} products={productsRes} />
    </div>
  )
}
