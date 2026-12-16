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
  const previewQuery =
    !ctx.isSubdomain && ctx.previewTheme
      ? `?preview_theme=${ctx.previewTheme}`
      : ""

  return (
    <main className="py-12 sm:py-16">
      <div className="site-wrap max-w-4xl space-y-10">
        <header className="space-y-4 pb-8 border-b border-site-line">
          <Link
            href={`${getSiteLink(ctx.basePath, "/")}${previewQuery}`}
            className="text-site-muted hover:text-site-ink tabular-mono text-xs inline-block"
          >
            ← 返回 {shortName} 首页
          </Link>
          <div className="space-y-2">
            <h1 className="site-h1 text-site-ink">{shortName} 服务条款</h1>
          </div>
        </header>

        <article className="rounded-site-card border border-site-line bg-site-surface/50 p-7 sm:p-10">
          <MarkdownView content={termsMd} />
        </article>
      </div>
    </main>
  )
}
