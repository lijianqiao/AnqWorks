/**
 * 独立产品官网模块 5：产品详细介绍（SiteAbout，仅 classic 保留）
 *
 * 10 套新风格首页不再铺整段长文（长文放文档中心），classic 保留原有行为确保旧站兼容。
 */

import Link from "next/link"
import type { ProductDetail, ProductDocSummary } from "@/lib/types"
import { getProductShortName, getSiteLink } from "@/lib/product-site"
import { MarkdownView } from "@/components/content/markdown-view"

interface SiteAboutProps {
  product: ProductDetail
  docs: ProductDocSummary[]
  basePath: string
  previewQuery: string
}

export function SiteAbout({
  product,
  docs,
  basePath,
  previewQuery,
}: SiteAboutProps) {
  if (!product.description_md.trim()) return null

  const shortName = getProductShortName(product.name)

  return (
    <section className="py-16 border-b border-site-line">
      <div className="site-wrap grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-4 space-y-3">
          <h2 className="site-h2 text-site-ink">关于 {shortName}</h2>
          {docs.length > 0 && (
            <div className="pt-2 space-y-2">
              <div className="tabular-mono text-[11px] uppercase tracking-[0.06em] text-site-muted">
                快速阅读
              </div>
              <ul className="space-y-1.5 text-[14px]">
                {docs.slice(0, 5).map((doc) => (
                  <li key={doc.id}>
                    <Link
                      href={`${getSiteLink(basePath, `/docs/${doc.slug}`)}${previewQuery}`}
                      className="text-site-accent hover:underline"
                    >
                      {doc.title} →
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
        <div className="lg:col-span-8 rounded-site-card border border-site-line bg-site-bg p-7 sm:p-9">
          <MarkdownView content={product.description_md} />
        </div>
      </div>
    </section>
  )
}
