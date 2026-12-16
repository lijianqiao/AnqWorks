/**
 * 独立产品文档中心入口页（/docs -> 自动跳转首篇已发布文档）
 */

import Link from "next/link"
import { notFound, redirect } from "next/navigation"
import { getProductShortName, getSiteLink } from "@/lib/product-site"
import {
  getSiteRequestContext,
  loadEnabledSiteProduct,
  loadSiteDocs,
} from "@/lib/product-site-server"

export const dynamic = "force-dynamic"

export default async function ProductSiteDocsIndexPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const [product, docs, ctx] = await Promise.all([
    loadEnabledSiteProduct(slug),
    loadSiteDocs(slug),
    getSiteRequestContext(slug),
  ])

  if (!product) {
    notFound()
  }

  const previewQuery =
    !ctx.isSubdomain && ctx.previewTheme
      ? `?preview_theme=${ctx.previewTheme}`
      : ""

  if (docs.length > 0) {
    redirect(`${getSiteLink(ctx.basePath, `/docs/${docs[0].slug}`)}${previewQuery}`)
  }

  const shortName = getProductShortName(product.name)

  return (
    <main className="py-20">
      <div className="site-wrap max-w-2xl">
        <div className="rounded-site-card border border-site-line bg-site-surface p-10 text-center space-y-4">
          <h1 className="site-h2 text-site-ink">
            {shortName} 文档正在整理中
          </h1>
          <p className="text-[14.5px] text-site-muted">
            暂未公开发布使用文档，你可以先查看产品概览或版本更新日志。
          </p>
          <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
            <Link
              href={`${getSiteLink(ctx.basePath, "/")}${previewQuery}`}
              className="press-btn min-h-[44px] px-5 rounded-site-button border border-site-line bg-site-bg hover:bg-site-surface-2 text-[14px] font-medium text-site-ink inline-flex items-center"
            >
              ← 返回首页
            </Link>
            <Link
              href={`${getSiteLink(ctx.basePath, "/changelog")}${previewQuery}`}
              className="press-btn min-h-[44px] px-5 rounded-site-button bg-site-accent text-site-on-accent text-[14px] font-medium inline-flex items-center"
            >
              查看更新日志
            </Link>
          </div>
        </div>
      </div>
    </main>
  )
}
