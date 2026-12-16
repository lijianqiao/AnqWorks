/**
 * 独立产品官网隐私策略页（/privacy，复用 `products.privacy_policy_md`）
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
  if (!product) return { title: "隐私策略" }
  return {
    title: "隐私策略",
    description: `${product.name} 隐私策略与数据使用说明。`,
    alternates: { canonical: `${ctx.canonicalOrigin}/privacy` },
  }
}

export default async function ProductSitePrivacyPage({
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
  const policyMd = product.privacy_policy_md?.trim() ?? ""
  const updatedDate = product.privacy_policy_updated_at
    ? product.privacy_policy_updated_at.slice(0, 10)
    : ""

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
            <div className="flex flex-wrap items-center gap-2.5 tabular-mono text-xs text-[#6c6a64]">
              <span>PRIVACY POLICY</span>
              {updatedDate && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>最后更新：{updatedDate}</span>
                </>
              )}
            </div>
            <h1 className="display-xl text-[#141413]">{shortName} 隐私策略</h1>
          </div>
        </header>

        {policyMd ? (
          <article className="rounded-[16px] border border-[#e6dfd8] bg-white p-7 sm:p-10">
            <MarkdownView content={policyMd} />
          </article>
        ) : (
          <div className="rounded-[16px] border border-[#e6dfd8] bg-white p-8 text-sm text-[#6c6a64]">
            该产品尚未配置独立的隐私策略正文。
          </div>
        )}
      </div>
    </main>
  )
}
