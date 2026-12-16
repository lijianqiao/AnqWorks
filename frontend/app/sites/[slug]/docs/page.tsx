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

  if (docs.length > 0) {
    redirect(getSiteLink(ctx.basePath, `/docs/${docs[0].slug}`))
  }

  const shortName = getProductShortName(product.name)

  return (
    <main className="py-20">
      <div className="wrap max-w-2xl">
        <div className="rounded-[16px] border border-[#e6dfd8] bg-white p-10 text-center space-y-4">
          <div className="caption-upper text-[#6c6a64]">DOCUMENTATION</div>
          <h1 className="font-serif text-3xl font-normal text-[#141413]">
            {shortName} 文档正在整理中
          </h1>
          <p className="text-[14.5px] text-[#6c6a64]">
            暂未公开发布使用文档，你可以先查看产品概览或版本更新日志。
          </p>
          <div className="pt-2 flex items-center justify-center gap-3">
            <Link
              href={getSiteLink(ctx.basePath, "/")}
              className="press-btn h-10 px-5 rounded-[8px] border border-[#e6dfd8] bg-[#faf9f5] hover:bg-[#f5f0e8] text-[14px] font-medium text-[#141413] inline-flex items-center"
            >
              ← 返回首页
            </Link>
            <Link
              href={getSiteLink(ctx.basePath, "/changelog")}
              className="press-btn h-10 px-5 rounded-[8px] text-white text-[14px] font-medium inline-flex items-center"
              style={{ backgroundColor: "var(--product-accent)" }}
            >
              查看更新日志
            </Link>
          </div>
        </div>
      </div>
    </main>
  )
}
