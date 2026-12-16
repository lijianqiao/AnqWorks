/**
 * 独立产品文档阅读页（/docs/[docSlug]）
 *
 * 全量使用 `--site-*` 变量，深色/浅色 10 套风格下目录、正文、TOC、翻页卡均保持清晰对比度。
 */

import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { fetchPublicProductDocBySlug } from "@/lib/api"
import {
  extractMarkdownToc,
  getPrevNextDocs,
  getSiteLink,
  groupDocsByCategory,
} from "@/lib/product-site"
import {
  getSiteRequestContext,
  loadEnabledSiteProduct,
  loadSiteDocs,
} from "@/lib/product-site-server"
import { MarkdownView } from "@/components/content/markdown-view"
import { DocsSidebar } from "@/components/product-site/docs-sidebar"

export const dynamic = "force-dynamic"

interface DocPageProps {
  params: Promise<{ slug: string; docSlug: string }>
}

async function loadDoc(slug: string, docSlug: string) {
  try {
    return await fetchPublicProductDocBySlug(slug, docSlug)
  } catch {
    return null
  }
}

export async function generateMetadata({
  params,
}: DocPageProps): Promise<Metadata> {
  const { slug, docSlug } = await params
  const [product, doc, ctx] = await Promise.all([
    loadEnabledSiteProduct(slug),
    loadDoc(slug, docSlug),
    getSiteRequestContext(slug),
  ])

  if (!product || !doc) {
    return { title: "未找到文档" }
  }

  return {
    title: doc.title,
    description: doc.summary || `${product.name} ${doc.category}：${doc.title}`,
    alternates: {
      canonical: `${ctx.canonicalOrigin}/docs/${doc.slug}`,
    },
  }
}

export default async function ProductSiteDocDetailPage({
  params,
}: DocPageProps) {
  const { slug, docSlug } = await params
  const [product, docs, doc, ctx] = await Promise.all([
    loadEnabledSiteProduct(slug),
    loadSiteDocs(slug),
    loadDoc(slug, docSlug),
    getSiteRequestContext(slug),
  ])

  if (!product || !doc) {
    notFound()
  }

  const groups = groupDocsByCategory(docs)
  const { prev, next } = getPrevNextDocs(docs, doc.slug)
  const toc = extractMarkdownToc(doc.content_md)
  const updatedDate = doc.updated_at ? doc.updated_at.slice(0, 10) : ""
  const previewQuery =
    !ctx.isSubdomain && ctx.previewTheme
      ? `?preview_theme=${ctx.previewTheme}`
      : ""

  return (
    <main className="py-10 sm:py-14">
      <div className="site-wrap">
        <div className="lg:grid lg:grid-cols-12 lg:gap-10">
          {/* 左侧分类导航 */}
          <DocsSidebar
            groups={groups}
            currentDocSlug={doc.slug}
            basePath={ctx.basePath}
            previewQuery={previewQuery}
          />

          {/* 中间正文阅读区 */}
          <article
            className={
              toc.length > 0
                ? "lg:col-span-6 space-y-8"
                : "lg:col-span-9 space-y-8"
            }
          >
            <header className="space-y-3 pb-6 border-b border-site-line">
              <div className="flex flex-wrap items-center gap-2 tabular-mono text-xs text-site-muted">
                <span className="text-site-ink font-medium">{doc.category}</span>
                {updatedDate && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>更新于 {updatedDate}</span>
                  </>
                )}
              </div>
              <h1 className="site-h2 text-site-ink">{doc.title}</h1>
              {doc.summary && (
                <p className="text-[15.5px] leading-[1.7] text-site-muted">
                  {doc.summary}
                </p>
              )}
            </header>

            <div className="min-w-0">
              <MarkdownView content={doc.content_md} />
            </div>

            {/* 上一篇 / 下一篇导航 */}
            {(prev || next) && (
              <nav
                aria-label="文档翻页"
                className="pt-8 border-t border-site-line grid grid-cols-1 sm:grid-cols-2 gap-4"
              >
                <div>
                  {prev && (
                    <Link
                      href={`${getSiteLink(ctx.basePath, `/docs/${prev.slug}`)}${previewQuery}`}
                      className="block rounded-site-card border border-site-line bg-site-surface/60 hover:bg-site-surface p-4 transition-colors"
                    >
                      <div className="tabular-mono text-[11px] text-site-muted">
                        ← 上一篇
                      </div>
                      <div className="mt-1 text-[14px] font-medium text-site-ink">
                        {prev.title}
                      </div>
                    </Link>
                  )}
                </div>
                <div className="sm:text-right">
                  {next && (
                    <Link
                      href={`${getSiteLink(ctx.basePath, `/docs/${next.slug}`)}${previewQuery}`}
                      className="block rounded-site-card border border-site-line bg-site-surface/60 hover:bg-site-surface p-4 transition-colors"
                    >
                      <div className="tabular-mono text-[11px] text-site-muted">
                        下一篇 →
                      </div>
                      <div className="mt-1 text-[14px] font-medium text-site-ink">
                        {next.title}
                      </div>
                    </Link>
                  )}
                </div>
              </nav>
            )}
          </article>

          {/* 右侧页内大纲 TOC */}
          {toc.length > 0 && (
            <aside className="hidden lg:block lg:col-span-3">
              <div className="sticky top-24 max-h-[calc(100vh-7rem)] overflow-y-auto pl-4 border-l border-site-line space-y-3">
                <div className="tabular-mono text-[11px] uppercase tracking-[0.08em] text-site-muted">
                  本页目录
                </div>
                <ul className="space-y-2 text-[13px]">
                  {toc.map((item) => (
                    <li
                      key={item.id}
                      className={item.level === 3 ? "pl-3" : undefined}
                    >
                      <a
                        href={`#${item.id}`}
                        className="block leading-snug text-site-muted hover:text-site-ink transition-colors"
                      >
                        {item.text}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            </aside>
          )}
        </div>
      </div>
    </main>
  )
}
