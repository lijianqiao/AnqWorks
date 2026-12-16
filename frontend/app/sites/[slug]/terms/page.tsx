/**
 * 独立产品官网服务条款页（/terms，复用 `site_config.terms_md`）
 */

import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import {
  getProductShortName,
  getSiteLink,
  normalizeProductSiteConfig,
} from "@/lib/product-site"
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
  if (!product) return { title: "服务条款" }
  return {
    title: "服务条款",
    description: `${product.name} 服务条款与使用许可说明。`,
    alternates: { canonical: `${ctx.canonicalOrigin}/terms` },
  }
}

export default async function ProductSiteTermsPage({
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

  const siteCfg = normalizeProductSiteConfig(product.site_config)
  const termsMd = siteCfg.terms_md.trim()
  if (!termsMd) {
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
            <div className="caption-upper text-[#6c6a64]">TERMS OF SERVICE</div>
            <h1 className="display-xl text-[#141413]">{shortName} 服务条款</h1>
          </div>
        </header>

        <article className="rounded-[16px] border border-[#e6dfd8] bg-white p-7 sm:p-10">
          <MarkdownView content={termsMd} />
        </article>
      </div>
    </main>
  )
}
