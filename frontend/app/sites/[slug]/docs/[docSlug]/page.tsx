/**
 * 独立产品文档阅读页（/docs/[docSlug]）
 *
 * 布局结构：
 * - 左侧（3 列）：按单层分组分类组织的文档目录（移动端可折叠）；
 * - 中间（6 或 9 列）：分类面包屑、标题、摘要、Markdown 正文、底部上一篇/下一篇切换；
 * - 右侧（3 列，仅存在 H2/H3 标题时展示）：粘性页内大纲（TOC）锚点跳转。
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

  return (
    <main className="py-10 sm:py-14">
      <div className="wrap">
        <div className="lg:grid lg:grid-cols-12 lg:gap-10">
          {/* 左侧分类导航 */}
          <DocsSidebar
            groups={groups}
            currentDocSlug={doc.slug}
            basePath={ctx.basePath}
          />

          {/* 中间正文阅读区 */}
          <article
            className={
              toc.length > 0 ? "lg:col-span-6 space-y-8" : "lg:col-span-9 space-y-8"
            }
          >
            <header className="space-y-3 pb-6 border-b border-[#e6dfd8]">
              <div className="flex flex-wrap items-center gap-2 tabular-mono text-xs text-[#6c6a64]">
                <span style={{ color: "var(--product-accent)" }}>
                  {doc.category}
                </span>
                {updatedDate && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>更新于 {updatedDate}</span>
                  </>
                )}
              </div>
              <h1 className="font-serif text-3xl sm:text-4xl font-normal tracking-[-0.5px] text-[#141413]">
                {doc.title}
              </h1>
              {doc.summary && (
                <p className="text-[15.5px] leading-[1.7] text-[#6c6a64]">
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
                className="pt-8 border-t border-[#e6dfd8] grid grid-cols-1 sm:grid-cols-2 gap-4"
              >
                <div>
                  {prev && (
                    <Link
                      href={getSiteLink(ctx.basePath, `/docs/${prev.slug}`)}
                      className="block rounded-[12px] border border-[#e6dfd8] bg-white hover:bg-[#f5f0e8] p-4 transition-colors"
                    >
                      <div className="tabular-mono text-[11px] text-[#8e8b82]">
                        ← 上一篇
                      </div>
                      <div className="mt-1 text-[14px] font-medium text-[#141413]">
                        {prev.title}
                      </div>
                    </Link>
                  )}
                </div>
                <div className="sm:text-right">
                  {next && (
                    <Link
                      href={getSiteLink(ctx.basePath, `/docs/${next.slug}`)}
                      className="block rounded-[12px] border border-[#e6dfd8] bg-white hover:bg-[#f5f0e8] p-4 transition-colors"
                    >
                      <div className="tabular-mono text-[11px] text-[#8e8b82]">
                        下一篇 →
                      </div>
                      <div className="mt-1 text-[14px] font-medium text-[#141413]">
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
              <div className="sticky top-24 max-h-[calc(100vh-7rem)] overflow-y-auto pl-4 border-l border-[#e6dfd8] space-y-3">
                <div className="tabular-mono text-[11px] uppercase tracking-[0.08em] text-[#6c6a64]">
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
                        className="block leading-snug text-[#6c6a64] hover:text-[#141413] transition-colors"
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
