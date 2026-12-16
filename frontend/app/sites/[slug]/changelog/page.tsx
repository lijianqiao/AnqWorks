/**
 * 独立产品官网更新日志页（/changelog，复用产品 `releases` 表）
 */

import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { getProductShortName, getSiteLink } from "@/lib/product-site"
import {
  getSiteRequestContext,
  loadEnabledSiteProduct,
} from "@/lib/product-site-server"
import { MarkdownView } from "@/components/content/markdown-view"

export const dynamic = "force-dynamic"

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const [product, ctx] = await Promise.all([
    loadEnabledSiteProduct(slug),
    getSiteRequestContext(slug),
  ])
  if (!product) return { title: "更新日志" }
  return {
    title: "更新日志",
    description: `${product.name} 版本迭代与更新日志历史。`,
    alternates: { canonical: `${ctx.canonicalOrigin}/changelog` },
  }
}

export default async function ProductSiteChangelogPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const [product, ctx] = await Promise.all([
    loadEnabledSiteProduct(slug),
    getSiteRequestContext(slug),
  ])

  if (!product) {
    notFound()
  }

  const shortName = getProductShortName(product.name)

  return (
    <main className="py-12 sm:py-16">
      <div className="wrap max-w-4xl space-y-10">
        <header className="space-y-4 pb-8 border-b border-[#e6dfd8]">
          <Link
            href={getSiteLink(ctx.basePath, "/")}
            className="editorial-link tabular-mono text-xs"
          >
            ← 返回 {shortName} 首页
          </Link>
          <div className="space-y-2">
            <div className="caption-upper text-[#6c6a64]">CHANGELOG</div>
            <h1 className="display-xl text-[#141413]">更新日志</h1>
            <p className="text-[15.5px] text-[#6c6a64]">
              记录 {shortName} 的每个版本发布、功能演进与问题修复。
            </p>
          </div>
        </header>

        {product.releases.length === 0 ? (
          <div className="rounded-[14px] border border-[#e6dfd8] bg-white p-8 text-sm text-[#6c6a64]">
            暂无历史版本日志，后续发布新版本后将在此按时间倒序展示。
          </div>
        ) : (
          <div className="space-y-6">
            {product.releases.map((rel, idx) => (
              <article
                key={rel.id}
                className="rounded-[16px] border border-[#e6dfd8] bg-white p-6 sm:p-8 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#efe9de]">
                  <div className="flex items-center gap-3">
                    <span
                      className="tabular-mono text-[15px] font-medium"
                      style={{ color: "var(--product-accent)" }}
                    >
                      {rel.version}
                    </span>
                    {idx === 0 && (
                      <span className="tabular-mono text-[11px] px-2.5 py-0.5 rounded-full bg-[#efe9de] text-[#141413]">
                        LATEST
                      </span>
                    )}
                    <span className="tabular-mono text-xs text-[#8e8b82]">
                      {rel.release_date}
                    </span>
                  </div>
                  {rel.release_url && (
                    <a
                      href={rel.release_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="editorial-link tabular-mono text-xs"
                    >
                      查看发行版 ↗
                    </a>
                  )}
                </div>
                <MarkdownView
                  content={rel.changelog_md || "常规稳定性优化与细节改进。"}
                />
              </article>
            ))}
          </div>
        )}
      </div>
    </main>
  )
}
