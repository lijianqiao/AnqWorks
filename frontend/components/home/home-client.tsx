/**
 * 前台主叙事首页装配壳（HomeClient — DESIGN.md v2.0.0 Editorial Precision System）
 *
 * 严格遵循表面明暗交替节奏与刊物级留白秩序：
 * - TopNav: 64px 暖奶油毛玻璃顶栏 + 1.5px 珊瑚红阅读进度细线
 * - Band 1 (#faf9f5): 个人主页首屏——「一个不成功，但单纯有趣的人。」400 细衬线核心锚点 + 落地阴影 3D 陶瓷雕塑
 * - Band 2 (#faf9f5 + #efe9de 无阴影卡片): 带极简 1px 几何微图示的 5 项目矩阵（整卡点击联动下方窗口）
 * - Band 3 (#f5f0e8 柔和过渡带 + #ffffff 等高双窗): Supabase 风格动态交互窗口 + 一键复制快启卡
 * - Band 4 (#181715 全宽暖炭黑带): 极简全栈工程与可切换代码窗
 * - Band 5 (#faf9f5 + #efe9de 时间轴随笔卡): 三列刊物级文章目录 + 垂直时间轴手记
 * - Band 6 (#cc785c 全幅珊瑚红召唤带): 个人开源主页与 ZephBar 直链
 * - Band 7 (#181715): 暖炭黑页脚
 */
"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import type { Post, Product, SiteProfile } from "@/lib/types"
import { normalizeHomeConfig, selectHomeItems } from "@/lib/home-config"
import { LenisProvider } from "@/components/layout/lenis-provider"
import { TranslucentNav } from "@/components/layout/translucent-nav"
import { CommandPalette } from "@/components/layout/command-palette"
import { MonumentalFooter } from "@/components/layout/monumental-footer"
import { SplitReveal } from "@/components/motion/split-reveal"
import { Global3DWrapper } from "@/components/three/global-3d-wrapper"
import { ProductPlayground } from "@/components/sandbox/product-playground"
import { ArchitectureCodeBand } from "@/components/home/architecture-code-band"
import { WritingSection } from "@/components/content/writing-section"
import { MicrosoftStoreIcon } from "@/components/ui/microsoft-store-icon"
import { getProductSiteUrl } from "@/lib/product-site"

interface HomeClientProps {
  profile: SiteProfile
  products: Product[]
  posts: Post[]
}

const STATUS_DOT: Record<
  Product["status"],
  { label: string; colorClass: string }
> = {
  published: { label: "Released", colorClass: "bg-[#24b47e]" },
  beta: { label: "Beta", colorClass: "bg-[#d4a017]" },
  wip: { label: "In Progress", colorClass: "bg-[#8e8b82]" },
}

/** 每个作品专属的 1px 精密几何微图示（仅用炭黑 #181715 + 珊瑚红 #cc785c） */
function ProductMotif({ slug }: { slug: string }) {
  if (slug === "zephbar") {
    return (
      <svg width="40" height="24" viewBox="0 0 40 24" fill="none" aria-hidden="true">
        <rect x="2" y="5" width="36" height="14" rx="7" stroke="#181715" strokeWidth="1.25" />
        <circle cx="10" cy="12" r="2.2" fill="#cc785c" />
        <line x1="16" y1="12" x2="30" y2="12" stroke="#181715" strokeWidth="1.25" strokeLinecap="round" />
      </svg>
    )
  }
  if (slug === "lolping-rust") {
    return (
      <svg width="28" height="28" viewBox="0 0 28 28" fill="none" aria-hidden="true">
        <circle cx="14" cy="14" r="10.5" stroke="#181715" strokeWidth="1.25" />
        <line x1="14" y1="3.5" x2="14" y2="8" stroke="#181715" strokeWidth="1.25" strokeLinecap="round" />
        <line x1="14" y1="20" x2="14" y2="24.5" stroke="#181715" strokeWidth="1.25" strokeLinecap="round" />
        <line x1="3.5" y1="14" x2="8" y2="14" stroke="#181715" strokeWidth="1.25" strokeLinecap="round" />
        <line x1="20" y1="14" x2="24.5" y2="14" stroke="#181715" strokeWidth="1.25" strokeLinecap="round" />
        <circle cx="14" cy="14" r="2.5" fill="#cc785c" />
      </svg>
    )
  }
  if (slug === "cmdb-ai") {
    return (
      <svg width="34" height="26" viewBox="0 0 34 26" fill="none" aria-hidden="true">
        <circle cx="6" cy="13" r="3" stroke="#181715" strokeWidth="1.25" />
        <circle cx="27" cy="6" r="3" stroke="#181715" strokeWidth="1.25" />
        <circle cx="27" cy="20" r="3" fill="#cc785c" />
        <path d="M9 13H17L24 6.5M17 13L24 19.5" stroke="#181715" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    )
  }
  if (slug === "ncm") {
    return (
      <svg width="32" height="24" viewBox="0 0 32 24" fill="none" aria-hidden="true">
        <rect x="2" y="3" width="28" height="18" rx="3" stroke="#181715" strokeWidth="1.25" />
        <line x1="7" y1="9" x2="19" y2="9" stroke="#181715" strokeWidth="1.25" strokeLinecap="round" />
        <line x1="7" y1="15" x2="24" y2="15" stroke="#cc785c" strokeWidth="1.4" strokeLinecap="round" />
      </svg>
    )
  }
  if (slug === "itassets") {
    return (
      <svg width="26" height="26" viewBox="0 0 26 26" fill="none" aria-hidden="true">
        <rect x="3" y="3" width="8" height="8" rx="1.5" stroke="#181715" strokeWidth="1.25" />
        <rect x="15" y="3" width="8" height="8" rx="1.5" stroke="#181715" strokeWidth="1.25" />
        <rect x="3" y="15" width="8" height="8" rx="1.5" stroke="#181715" strokeWidth="1.25" />
        <rect x="15" y="15" width="8" height="8" rx="1.5" fill="#cc785c" />
      </svg>
    )
  }
  return (
    <svg width="28" height="24" viewBox="0 0 28 24" fill="none" aria-hidden="true">
      <rect x="3" y="4" width="22" height="16" rx="3" stroke="#181715" strokeWidth="1.25" />
      <circle cx="14" cy="12" r="2.2" fill="#cc785c" />
    </svg>
  )
}

export function HomeClient({ profile, products, posts }: HomeClientProps) {
  const homeConfig = normalizeHomeConfig(profile.home_config)
  const homeProducts = selectHomeItems(
    products,
    homeConfig.featured_product_ids,
    homeConfig.products_limit
  )
  const allArticles = posts.filter((p) => p.kind === "article")
  const allNotes = posts.filter((p) => p.kind === "note")
  const homeArticles = selectHomeItems(
    allArticles,
    homeConfig.featured_article_ids,
    homeConfig.articles_limit
  )
  const homeNotes = selectHomeItems(
    allNotes,
    homeConfig.featured_note_ids,
    homeConfig.notes_limit
  )

  const [paletteOpen, setPaletteOpen] = useState(false)
  const [activePost, setActivePost] = useState<Post | null>(null)
  const [selectedProductSlug, setSelectedProductSlug] = useState(
    homeProducts[0]?.slug ?? products[0]?.slug ?? ""
  )

  const flagship = homeProducts[0] ?? products[0]
  const flagshipShortName = flagship
    ? flagship.name.replace(/（.*?）|\(.*?\)/g, "").trim()
    : ""
  const developerName = profile.display_name?.trim() || "lijianqiao"
  const githubProfileUrl =
    profile.social_links.find((l) =>
      l.label.toLowerCase().includes("github")
    )?.url || "https://github.com/lijianqiao"

  // 全局 Cmd+K / Ctrl+K 0ms 瞬开快捷键
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault()
        setPaletteOpen((prev) => !prev)
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [])

  function jumpToPreview(slug: string) {
    setSelectedProductSlug(slug)
    document.getElementById("windows")?.scrollIntoView({ behavior: "smooth" })
  }

  return (
    <LenisProvider>
      <div className="min-h-screen bg-[#faf9f5] text-[#141413]">
        <TranslucentNav
          onOpenPalette={() => setPaletteOpen(true)}
          githubUrl={githubProfileUrl}
        />

        <main>
          {/* Band 1: 个人主页首屏（做减法去重，把气场完全让给个人签名） */}
          <section className="py-14 sm:py-20 bg-[#faf9f5]">
            <div className="wrap">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-14 items-center">
                <div className="lg:col-span-7 space-y-6">
                  <div className="inline-flex items-center gap-2 rounded-full bg-[#efe9de] px-3 py-1 text-[13px] font-medium text-[#141413]">
                    <span className="h-[7px] w-[7px] rounded-full bg-[#24b47e]" />
                    <span>独立开发 · 持续造轮子</span>
                  </div>

                  <div className="space-y-3">
                    <p className="text-[15px] text-[#6c6a64]">
                      你好，我是{" "}
                      <a
                        href={githubProfileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="editorial-link font-medium"
                      >
                        {developerName}
                      </a>
                    </p>

                    <h1 className="display-xl text-[#141413]">
                      <SplitReveal
                        lines={["一个不成功，", "但单纯有趣的人"]}
                        accentSuffix="。"
                      />
                    </h1>
                  </div>

                  <p className="max-w-[540px] text-[16.5px] leading-[1.7] text-[#3d3d3a]">
                    {profile.headline}
                  </p>

                  <div className="pt-2 flex flex-wrap items-center gap-3">
                    <a
                      href="#products"
                      className="press-btn h-10 px-5 rounded-[8px] bg-[#cc785c] hover:bg-[#a9583e] text-white inline-flex items-center gap-2 text-[14px] font-medium"
                    >
                      <span>浏览我的作品</span>
                      <span aria-hidden="true">↓</span>
                    </a>
                    <a
                      href="#writing"
                      className="press-btn h-10 px-5 rounded-[8px] border border-[#e6dfd8] bg-[#faf9f5] hover:bg-[#f5f0e8] text-[#141413] inline-flex items-center text-[14px] font-medium"
                    >
                      读几篇随笔
                    </a>
                  </div>
                </div>

                {/* 右 5 列：带接触投影的 3D 陶瓷雕塑展柜 */}
                <div className="lg:col-span-5">
                  <Global3DWrapper />
                </div>
              </div>

              {/* 底部精简坐标条（无重复姓名） */}
              <div className="mt-14 pt-6 border-t border-[#e6dfd8] grid grid-cols-2 md:grid-cols-4 gap-6">
                <div>
                  <div className="caption-upper text-[#6c6a64]">STUDIO</div>
                  <div className="mt-1.5 tabular-mono text-[15px] text-[#141413]">
                    AnqWorks
                  </div>
                </div>
                <div>
                  <div className="caption-upper text-[#6c6a64]">STACK</div>
                  <div className="mt-1.5 tabular-mono text-[15px] text-[#141413]">
                    Rust · Python · Web
                  </div>
                </div>
                <div>
                  <div className="caption-upper text-[#6c6a64]">OPEN SOURCE</div>
                  <div className="mt-1.5 tabular-mono text-[15px] text-[#141413]">
                    {products.length} 个代表开源项目
                  </div>
                </div>
                <div>
                  <div className="caption-upper text-[#6c6a64]">RELEASES</div>
                  <div className="mt-1.5 tabular-mono text-[15px] text-[#141413]">
                    GitHub 直链分发
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Band 2: 暖米色特性卡片组（含专属 1px 几何微图示 + 整卡联动下方预览） */}
          <section id="products" className="py-16 lg:py-24 bg-[#faf9f5]">
            <div className="wrap space-y-10">
              {/* 刊物级全宽天头细线（取消机械 01 编号） */}
              <div className="pt-4 border-t border-[#e6dfd8] flex items-center justify-between gap-4 text-xs tabular-mono text-[#6c6a64]">
                <span className="uppercase tracking-[0.08em]">
                  Selected Works
                </span>
                <span>
                  {homeProducts.length < products.length
                    ? `${homeProducts.length} / ${products.length} FEATURED`
                    : `${homeProducts.length} REPOSITORIES`}
                </span>
              </div>

              <div className="max-w-2xl space-y-3">
                <h2 className="display-lg text-[#141413]">
                  少而精的自研作品矩阵
                </h2>
                <p className="text-[16px] leading-[1.6] text-[#3d3d3a]">
                  从原生 Rust 桌面效率工具到企业级 Python 网络自动化，点击任意卡片即可切入下方交互预览。
                </p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                {homeProducts.map((product, idx) => {
                  const status = STATUS_DOT[product.status]
                  const isActivePreview = selectedProductSlug === product.slug
                  const colSpan =
                    homeProducts.length === 1
                      ? "lg:col-span-12"
                      : homeProducts.length === 2 || homeProducts.length === 4
                        ? "lg:col-span-6"
                        : homeProducts.length === 5
                          ? idx < 2
                            ? "lg:col-span-6"
                            : "lg:col-span-4"
                          : "lg:col-span-4"

                  return (
                    <article
                      key={product.id}
                      onClick={() => jumpToPreview(product.slug)}
                      className={`${colSpan} group cursor-pointer rounded-[12px] p-7 sm:p-8 flex flex-col justify-between gap-6 min-h-[252px] border transition-colors ${
                        isActivePreview
                          ? "bg-[#e8e0d2] border-[#cc785c]/45"
                          : "bg-[#efe9de] border-transparent hover:bg-[#e8e0d2] hover:border-[#d6cdc4]"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div className="space-y-1.5">
                          <span className="inline-flex items-center gap-2 text-[12.5px] font-medium text-[#141413]">
                            <span
                              className={`h-[7px] w-[7px] rounded-full ${status.colorClass}`}
                            />
                            <span>{status.label}</span>
                            <span className="tabular-mono text-[#6c6a64] font-normal">
                              {product.latest_version || ""}
                            </span>
                          </span>
                        </div>

                        <div className="opacity-80 group-hover:opacity-100 transition-opacity shrink-0">
                          <ProductMotif slug={product.slug} />
                        </div>
                      </div>

                      <div className="space-y-2">
                        <h3 className="display-sm text-[#141413] group-hover:text-[#cc785c] transition-colors">
                          {product.name}
                        </h3>
                        <p className="text-[14px] leading-[1.6] text-[#3d3d3a] line-clamp-2">
                          {product.summary}
                        </p>
                      </div>

                      <div className="pt-4 border-t border-[#e6dfd8] flex items-center justify-between gap-3 tabular-mono text-xs text-[#6c6a64]">
                        <span className="truncate">
                          {product.platforms.join(" · ") || "Open Source"}
                        </span>
                        <div
                          className="flex items-center gap-3 shrink-0"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {product.site_enabled && (
                            <a
                              href={getProductSiteUrl(product.slug)}
                              target="_blank"
                              rel="noopener noreferrer"
                              title={`访问 ${product.name} 独立官网`}
                              className="inline-flex items-center gap-0.5 text-[#141413] hover:text-[#cc785c] font-medium transition-colors"
                            >
                              <span>官网</span>
                              <span aria-hidden="true">↗</span>
                            </a>
                          )}
                          {product.ms_store_url && (
                            <a
                              href={product.ms_store_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              title="前往 Microsoft Store 下载安装"
                              className="inline-flex items-center gap-1 text-[#141413] hover:text-[#cc785c] font-medium transition-colors"
                            >
                              <MicrosoftStoreIcon size={13} />
                              <span>商店</span>
                            </a>
                          )}
                          {product.pricing_enabled && (
                            <Link
                              href={`/products/${product.slug}/pricing`}
                              className="text-[#cc785c] hover:text-[#a9583e] font-medium transition-colors"
                            >
                              定价
                            </Link>
                          )}
                          {product.github_repo && (
                            <a
                              href={`https://github.com/${product.github_repo}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="hover:text-[#141413] transition-colors"
                            >
                              GitHub ↗
                            </a>
                          )}
                          <Link
                            href={`/products/${product.slug}`}
                            className="editorial-link"
                          >
                            详情
                          </Link>
                        </div>
                      </div>
                    </article>
                  )
                })}
              </div>
            </div>
          </section>

          {/* Band 3: Supabase 风格悬浮软件真实 UI 窗口展示 (#f5f0e8 过渡带) */}
          <section
            id="windows"
            className="py-20 lg:py-24 bg-[#f5f0e8] border-t border-[#e6dfd8]"
          >
            <div className="wrap space-y-10">
              <div className="pt-4 border-t border-[#e6dfd8] flex items-center justify-between gap-4 text-xs tabular-mono text-[#6c6a64]">
                <span className="text-[#cc785c] uppercase tracking-[0.08em]">
                  Live Inspection
                </span>
                <span>INTERACTIVE SHOWCASE</span>
              </div>

              <div className="max-w-2xl space-y-3">
                <h2 className="display-lg text-[#141413]">
                  让真实软件界面直接说话
                </h2>
                <p className="text-[16px] leading-[1.6] text-[#3d3d3a]">
                  切换下方任意作品标签，直接体验交互窗口、工程基线与一键上手命令。
                </p>
              </div>

              <ProductPlayground
                products={homeProducts}
                selectedSlug={selectedProductSlug}
                onSelectSlug={setSelectedProductSlug}
              />
            </div>
          </section>

          {/* Band 4: 全宽暖炭黑工程架构沉浸带（彻底拉开表面明暗节奏） */}
          <section
            id="architecture"
            className="py-20 lg:py-24 bg-[#181715] text-[#faf9f5] border-y border-[#2e2c28]"
          >
            <div className="wrap">
              <ArchitectureCodeBand
                onOpenPalette={() => setPaletteOpen(true)}
                latestVersion={flagship?.latest_version || "v0.2.4"}
              />
            </div>
          </section>

          {/* Band 5: 刊物级文章目录与时间轴随笔 */}
          <section id="writing" className="py-20 lg:py-24 bg-[#faf9f5]">
            <div className="wrap space-y-10">
              <div className="pt-4 border-t border-[#e6dfd8] flex items-center justify-between gap-4 text-xs tabular-mono text-[#6c6a64]">
                <span className="uppercase tracking-[0.08em]">
                  Writing &amp; Journal
                </span>
                <span>
                  {homeArticles.length} ARTICLES · {homeNotes.length} NOTES
                </span>
              </div>

              <div className="max-w-2xl space-y-3">
                <h2 className="display-lg text-[#141413]">文章与开发随笔</h2>
              </div>

              <WritingSection
                articles={homeArticles}
                notes={homeNotes}
                activePost={activePost}
                onOpenPost={(post) => setActivePost(post)}
                onClosePost={() => setActivePost(null)}
              />
            </div>
          </section>

          {/* Band 6: 全幅陶土珊瑚红开源召唤带 */}
          <section id="download" className="pb-20 bg-[#faf9f5]">
            <div className="wrap">
              <div className="rounded-[12px] bg-[#cc785c] text-white p-8 sm:p-12 flex flex-col md:flex-row md:items-center justify-between gap-7">
                <div className="max-w-xl space-y-2.5">
                  <div className="caption-upper text-white/80">
                    OPEN SOURCE · @{developerName.toUpperCase()}
                  </div>
                  <h2 className="display-sm text-white">
                    全部开源，下载即用，欢迎在 GitHub 交流或点个 Star。
                  </h2>
                  <p className="text-[14px] leading-[1.6] text-white/90">
                    无中间下载站、无广告捆绑、无登录墙。所有桌面软件与全栈项目源码及安装包均直接托管于 GitHub。
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3 shrink-0">
                  <a
                    href={githubProfileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="press-btn h-10 px-5 rounded-[8px] bg-[#faf9f5] hover:bg-white text-[#141413] inline-flex items-center gap-1.5 text-[14px] font-medium"
                  >
                    <span>访问 GitHub 主页</span>
                    <span aria-hidden="true">↗</span>
                  </a>
                  {flagship?.download_url && (
                    <a
                      href={flagship.download_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="press-btn h-10 px-5 rounded-[8px] border border-white/45 hover:bg-white/10 text-white inline-flex items-center gap-1.5 text-[14px] font-medium"
                    >
                      <span>
                        体验 {flagshipShortName} {flagship.latest_version}
                      </span>
                      <span aria-hidden="true">↗</span>
                    </a>
                  )}
                </div>
              </div>
            </div>
          </section>
        </main>

        {/* Band 7: 暖炭黑页脚 */}
        <MonumentalFooter profile={profile} products={products} />

        {/* 0ms 瞬开奶油指令面板 */}
        <CommandPalette
          open={paletteOpen}
          onClose={() => setPaletteOpen(false)}
          products={products}
          posts={posts}
          onSelectPost={(post) => setActivePost(post)}
        />
      </div>
    </LenisProvider>
  )
}
