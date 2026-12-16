/**
 * 独立产品官网首页（https://<slug>.anqworks.cc/）
 *
 * 页面结构（克制、清爽、无营销废话）：
 * 1. Hero 区：状态与版本标签、大标题、副标题、下载/商店/文档/定价直达按钮、主视觉截图；
 * 2. 核心特性网格（仅当后台配置了 `features` 时渲染）；
 * 3. 产品介绍正文（复用 `description_md`）；
 * 4. 近期版本动态（复用最新 3 条 `releases`，链接到 `/changelog`）；
 * 5. 常见问题 FAQ（仅当后台配置了 `faqs` 时渲染，使用原生 `<details>` 无 JS 负担）。
 */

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
  loadSiteDocs,
} from "@/lib/product-site-server"
import { MarkdownView } from "@/components/content/markdown-view"
import { MicrosoftStoreIcon } from "@/components/ui/microsoft-store-icon"

export const dynamic = "force-dynamic"

const STATUS_DOT: Record<string, string> = {
  published: "bg-[#24b47e]",
  beta: "bg-[#d4a017]",
  wip: "bg-[#8e8b82]",
}

export default async function ProductSiteHomePage({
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

  const siteCfg = normalizeProductSiteConfig(product.site_config)
  const shortName = getProductShortName(product.name)
  const heroTitle = siteCfg.hero_title || product.name
  const heroSubtitle = siteCfg.hero_subtitle || product.summary
  const heroImage = siteCfg.hero_image_url || product.cover_url
  const githubUrl = product.github_repo
    ? `https://github.com/${product.github_repo}`
    : ""
  const feedbackUrl =
    siteCfg.feedback_url || (githubUrl ? `${githubUrl}/issues` : "")
  const validFeatures = siteCfg.features.filter(
    (f) => f.title.trim() || f.description.trim()
  )
  const validFaqs = siteCfg.faqs.filter(
    (item) => item.question.trim() && item.answer.trim()
  )
  const recentReleases = product.releases.slice(0, 3)

  return (
    <main className="pb-24">
      {/* Band 1: Hero 主视觉 */}
      <section className="pt-14 pb-16 sm:pt-20 sm:pb-20 border-b border-[#e6dfd8]">
        <div className="wrap space-y-12">
          <div className="max-w-3xl space-y-6">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-2 rounded-full bg-[#efe9de] px-3 py-1 text-xs font-medium text-[#141413] tabular-mono">
                <span
                  className={`h-[7px] w-[7px] rounded-full ${
                    STATUS_DOT[product.status] ?? "bg-[#8e8b82]"
                  }`}
                />
                {siteCfg.hero_badge || product.status.toUpperCase()}
              </span>
              {product.latest_version && (
                <span
                  className="tabular-mono text-xs font-medium"
                  style={{ color: "var(--product-accent)" }}
                >
                  {product.latest_version}
                </span>
              )}
              {product.platforms.map((pf) => (
                <span
                  key={pf}
                  className="tabular-mono text-[11px] px-2.5 py-0.5 rounded-full border border-[#e6dfd8] bg-[#f5f0e8] text-[#6c6a64]"
                >
                  {pf}
                </span>
              ))}
            </div>

            <h1 className="display-xl text-[#141413]">{heroTitle}</h1>

            <p className="text-[17px] leading-[1.7] text-[#3d3d3a] max-w-2xl">
              {heroSubtitle}
            </p>

            <div className="pt-2 flex flex-wrap items-center gap-3">
              {product.ms_store_url && (
                <a
                  href={product.ms_store_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="press-btn h-11 px-5 rounded-[9px] text-white inline-flex items-center gap-2 text-[14px] font-medium hover:opacity-90 transition-opacity"
                  style={{ backgroundColor: "var(--product-accent)" }}
                >
                  <MicrosoftStoreIcon size={16} />
                  <span>微软商店安装</span>
                  <span aria-hidden="true">↗</span>
                </a>
              )}

              {product.download_url && (
                <a
                  href={product.download_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`press-btn h-11 px-5 rounded-[9px] inline-flex items-center gap-2 text-[14px] font-medium transition-opacity ${
                    product.ms_store_url
                      ? "bg-[#181715] hover:bg-[#2a2825] text-[#faf9f5]"
                      : "text-white hover:opacity-90"
                  }`}
                  style={
                    product.ms_store_url
                      ? undefined
                      : { backgroundColor: "var(--product-accent)" }
                  }
                >
                  <span>下载最新版本</span>
                  <span aria-hidden="true">↗</span>
                </a>
              )}

              {docs.length > 0 && (
                <Link
                  href={getSiteLink(ctx.basePath, "/docs")}
                  className="press-btn h-11 px-5 rounded-[9px] border border-[#e6dfd8] bg-[#faf9f5] hover:bg-[#f5f0e8] text-[#141413] inline-flex items-center gap-1.5 text-[14px] font-medium"
                >
                  <span>阅读文档</span>
                  <span aria-hidden="true">→</span>
                </Link>
              )}

              {product.pricing_enabled && (
                <Link
                  href={getSiteLink(ctx.basePath, "/pricing")}
                  className="press-btn h-11 px-5 rounded-[9px] border border-[#e6dfd8] bg-[#f5f0e8] hover:bg-[#efe9de] text-[#141413] inline-flex items-center text-[14px] font-medium"
                >
                  查看定价
                </Link>
              )}

              {githubUrl && (
                <a
                  href={githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="press-btn h-11 px-4 rounded-[9px] border border-[#e6dfd8] bg-white hover:bg-[#f5f0e8] text-[#3d3d3a] inline-flex items-center gap-1.5 text-[13.5px]"
                >
                  <span>GitHub</span>
                  <span aria-hidden="true">↗</span>
                </a>
              )}
            </div>
          </div>

          {heroImage && (
            <div className="rounded-[18px] border border-[#e6dfd8] bg-[#f5f0e8] p-2 sm:p-3 shadow-[0_18px_40px_-24px_rgba(20,20,19,0.22)]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={heroImage}
                alt={`${shortName} 界面预览`}
                className="w-full h-auto max-h-[540px] object-cover rounded-[12px] border border-[#e6dfd8]/80 bg-white"
              />
            </div>
          )}
        </div>
      </section>

      {/* Band 2: 核心特性网格 */}
      {validFeatures.length > 0 && (
        <section className="py-16 border-b border-[#e6dfd8]">
          <div className="wrap space-y-8">
            <div className="flex items-end justify-between gap-4">
              <div className="space-y-1.5">
                <div className="caption-upper text-[#6c6a64]">CAPABILITIES</div>
                <h2 className="font-serif text-3xl font-normal tracking-[-0.4px] text-[#141413]">
                  核心特性
                </h2>
              </div>
              {docs.length > 0 && (
                <Link
                  href={getSiteLink(ctx.basePath, "/docs")}
                  className="editorial-link text-sm"
                >
                  浏览全部文档（{docs.length} 篇）→
                </Link>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {validFeatures.map((feat, idx) => (
                <article
                  key={`${feat.title}-${idx}`}
                  className="rounded-[14px] border border-[#e6dfd8] bg-[#f5f0e8]/75 p-6 space-y-3"
                >
                  {feat.badge.trim() && (
                    <span
                      className="inline-block tabular-mono text-[11px] px-2.5 py-0.5 rounded-full bg-white border border-[#e6dfd8]"
                      style={{ color: "var(--product-accent)" }}
                    >
                      {feat.badge}
                    </span>
                  )}
                  <h3 className="text-[17px] font-medium text-[#141413]">
                    {feat.title}
                  </h3>
                  <p className="text-[14px] leading-[1.7] text-[#6c6a64]">
                    {feat.description}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Band 3: 产品详细说明 */}
      {product.description_md.trim() && (
        <section className="py-16 border-b border-[#e6dfd8]">
          <div className="wrap grid grid-cols-1 lg:grid-cols-12 gap-10">
            <div className="lg:col-span-4 space-y-3">
              <div className="caption-upper text-[#6c6a64]">OVERVIEW</div>
              <h2 className="font-serif text-3xl font-normal tracking-[-0.4px] text-[#141413]">
                关于 {shortName}
              </h2>
              {docs.length > 0 && (
                <div className="pt-2 space-y-2">
                  <div className="tabular-mono text-[11px] uppercase tracking-[0.06em] text-[#6c6a64]">
                    快速阅读
                  </div>
                  <ul className="space-y-1.5 text-[14px]">
                    {docs.slice(0, 5).map((doc) => (
                      <li key={doc.id}>
                        <Link
                          href={getSiteLink(ctx.basePath, `/docs/${doc.slug}`)}
                          className="editorial-link"
                        >
                          {doc.title} →
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
            <div className="lg:col-span-8 rounded-[16px] border border-[#e6dfd8] bg-white p-7 sm:p-9">
              <MarkdownView content={product.description_md} />
            </div>
          </div>
        </section>
      )}

      {/* Band 4: 最近更新日志预览 */}
      {recentReleases.length > 0 && (
        <section className="py-16 border-b border-[#e6dfd8]">
          <div className="wrap space-y-8">
            <div className="flex items-end justify-between gap-4">
              <div className="space-y-1.5">
                <div className="caption-upper text-[#6c6a64]">RELEASES</div>
                <h2 className="font-serif text-3xl font-normal tracking-[-0.4px] text-[#141413]">
                  近期更新
                </h2>
              </div>
              <Link
                href={getSiteLink(ctx.basePath, "/changelog")}
                className="editorial-link text-sm"
              >
                查看全部 {product.releases.length} 个版本 →
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {recentReleases.map((rel) => (
                <div
                  key={rel.id}
                  className="rounded-[14px] border border-[#e6dfd8] bg-white p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2 tabular-mono text-xs">
                      <span
                        className="font-medium"
                        style={{ color: "var(--product-accent)" }}
                      >
                        {rel.version}
                      </span>
                      <span className="text-[#8e8b82]">{rel.release_date}</span>
                    </div>
                    <p className="text-[13.5px] leading-[1.65] text-[#6c6a64] line-clamp-4 whitespace-pre-line">
                      {rel.changelog_md.replace(/[#*`>]/g, "").trim() ||
                        "常规稳定性优化与问题修复。"}
                    </p>
                  </div>
                  <Link
                    href={getSiteLink(ctx.basePath, "/changelog")}
                    className="tabular-mono text-xs text-[#141413] hover:underline"
                  >
                    阅读完整日志 →
                  </Link>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Band 5: 常见问题 FAQ */}
      {validFaqs.length > 0 && (
        <section className="py-16 border-b border-[#e6dfd8]">
          <div className="wrap grid grid-cols-1 lg:grid-cols-12 gap-10">
            <div className="lg:col-span-4 space-y-2">
              <div className="caption-upper text-[#6c6a64]">FAQ</div>
              <h2 className="font-serif text-3xl font-normal tracking-[-0.4px] text-[#141413]">
                常见问题
              </h2>
            </div>
            <div className="lg:col-span-8 divide-y divide-[#e6dfd8] rounded-[14px] border border-[#e6dfd8] bg-white">
              {validFaqs.map((item, idx) => (
                <details
                  key={`${item.question}-${idx}`}
                  className="group p-5 sm:p-6"
                  open={idx === 0}
                >
                  <summary className="cursor-pointer list-none flex items-center justify-between gap-4 text-[15.5px] font-medium text-[#141413]">
                    <span>{item.question}</span>
                    <span className="tabular-mono text-sm text-[#8e8b82] group-open:rotate-45 transition-transform">
                      +
                    </span>
                  </summary>
                  <p className="mt-3 text-[14px] leading-[1.75] text-[#6c6a64] whitespace-pre-line">
                    {item.answer}
                  </p>
                </details>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Band 6: 底部行动区 */}
      <section className="pt-16">
        <div className="wrap">
          <div className="rounded-[18px] border border-[#e6dfd8] bg-[#f5f0e8] px-7 py-10 sm:px-10 sm:py-12 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2 max-w-xl">
              <h2 className="font-serif text-3xl font-normal tracking-[-0.4px] text-[#141413]">
                开始使用 {shortName}
              </h2>
              <p className="text-[14.5px] text-[#6c6a64]">
                {product.latest_version
                  ? `当前最新版本 ${product.latest_version}`
                  : product.summary}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              {product.ms_store_url && (
                <a
                  href={product.ms_store_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="press-btn h-10 px-5 rounded-[8px] text-white inline-flex items-center gap-2 text-[14px] font-medium hover:opacity-90"
                  style={{ backgroundColor: "var(--product-accent)" }}
                >
                  <MicrosoftStoreIcon size={15} />
                  <span>微软商店安装 ↗</span>
                </a>
              )}
              {product.download_url && (
                <a
                  href={product.download_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="press-btn h-10 px-5 rounded-[8px] bg-[#181715] hover:bg-[#2a2825] text-[#faf9f5] inline-flex items-center gap-1.5 text-[14px] font-medium"
                >
                  <span>下载安装包 ↗</span>
                </a>
              )}
              {feedbackUrl && (
                <a
                  href={feedbackUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="press-btn h-10 px-4 rounded-[8px] border border-[#e6dfd8] bg-white hover:bg-[#faf9f5] text-[#141413] inline-flex items-center text-[13.5px]"
                >
                  问题反馈 ↗
                </a>
              )}
            </div>
          </div>
        </div>
      </section>
    </main>
  )
}
