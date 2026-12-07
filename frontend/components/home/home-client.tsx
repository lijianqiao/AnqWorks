/**
 * 前台主叙事首页装配壳（HomeClient — DESIGN.md v2.0.0 Editorial Precision System）
 *
 * 严格遵循表面明暗交替节奏（相邻区块绝不重复背景模式）：
 * - TopNav: 64px 暖奶油毛玻璃顶栏
 * - Band 1 (#faf9f5): 细字重 400 衬线大标题 + 右侧 16px 圆角 3D 陶瓷×炭黑×珊瑚红雕塑舞台 + 底部等宽参数条
 * - Band 2 (#faf9f5 + #efe9de 无阴影特性卡): 真实后端产品矩阵（feature-card-cream）
 * - Band 3 (#f5f0e8 柔和过渡带 + #ffffff 悬浮双窗): Supabase 风格真实桌面软件交互窗 + 资源对比/校验窗
 * - Band 4 (#181715 暖炭黑卡片): 全栈架构说明 + 可切换代码窗（product-mockup-dark）
 * - Band 5 (#faf9f5 + #efe9de 随笔卡): 细线文章目录（点击开 16px 阅读弹窗）+ 动态随笔
 * - Band 6 (#cc785c 全幅珊瑚红召唤带): 直接跳转 GitHub Releases 的唯一大面积彩色高潮
 * - Band 7 (#181715): 暖炭黑页脚
 */
"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import type { Post, Product, SiteProfile } from "@/lib/types"
import { LenisProvider } from "@/components/layout/lenis-provider"
import { TranslucentNav } from "@/components/layout/translucent-nav"
import { CommandPalette } from "@/components/layout/command-palette"
import { MonumentalFooter } from "@/components/layout/monumental-footer"
import { SplitReveal } from "@/components/motion/split-reveal"
import { Global3DWrapper } from "@/components/three/global-3d-wrapper"
import { ProductPlayground } from "@/components/sandbox/product-playground"
import { ArchitectureCodeBand } from "@/components/home/architecture-code-band"
import { WritingSection } from "@/components/content/writing-section"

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

export function HomeClient({ profile, products, posts }: HomeClientProps) {
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [activePost, setActivePost] = useState<Post | null>(null)
  const [selectedProductSlug, setSelectedProductSlug] = useState(
    products[0]?.slug ?? ""
  )

  const articles = posts.filter((p) => p.kind === "article")
  const notes = posts.filter((p) => p.kind === "note")
  const flagship = products[0]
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

  return (
    <LenisProvider>
      <div className="min-h-screen bg-[#faf9f5] text-[#141413]">
        <TranslucentNav
          onOpenPalette={() => setPaletteOpen(true)}
          primaryCtaHref="/#products"
          primaryCtaLabel="浏览作品"
          githubUrl={githubProfileUrl}
        />

        <main>
          {/* Band 1: 个人主页首屏（以 lijianqiao 本人为主角）+ 右侧 3D 陶瓷炭黑雕塑 */}
          <section className="py-14 sm:py-20 bg-[#faf9f5]">
            <div className="wrap">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-14 items-center">
                <div className="lg:col-span-7 space-y-6">
                  <div className="inline-flex items-center gap-2 rounded-full bg-[#efe9de] px-3 py-1 text-[13px] font-medium text-[#141413]">
                    <span className="h-[7px] w-[7px] rounded-full bg-[#24b47e]" />
                    <span>{profile.status_text || `${developerName} · 独立开发者`}</span>
                  </div>

                  <h1 className="display-xl text-[#141413]">
                    <SplitReveal
                      lines={[
                        `你好，我是 ${developerName}。`,
                        "一个不成功，",
                        "但单纯有趣的人。",
                      ]}
                    />
                  </h1>

                  <p className="max-w-[540px] text-[17px] leading-[1.7] text-[#252523]">
                    {profile.headline} 所有开源作品与代码均托管在{" "}
                    <a
                      href={githubProfileUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="editorial-link whitespace-nowrap"
                    >
                      GitHub ↗
                    </a>
                    。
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

                {/* 右 5 列：单一 WebGL 3D 陶瓷雕塑舞台（按需动态加载，不阻塞首屏 LCP） */}
                <div className="lg:col-span-5">
                  <Global3DWrapper />
                </div>
              </div>

              {/* 底部个人开发者坐标条 */}
              <div className="mt-14 pt-6 border-t border-[#e6dfd8] grid grid-cols-2 md:grid-cols-4 gap-6">
                <div>
                  <div className="caption-upper text-[#6c6a64]">DEVELOPER</div>
                  <div className="mt-1.5 tabular-mono text-[15px] text-[#141413]">
                    <a
                      href={githubProfileUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="editorial-link"
                    >
                      @{developerName}
                    </a>
                  </div>
                </div>
                <div>
                  <div className="caption-upper text-[#6c6a64]">FOCUS</div>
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
                  <div className="caption-upper text-[#6c6a64]">
                    DISTRIBUTION
                  </div>
                  <div className="mt-1.5 tabular-mono text-[15px] text-[#141413]">
                    GitHub Releases
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Band 2: 暖米色特性卡片组 (feature-card-cream #efe9de, 无阴影色块分区) */}
          <section id="products" className="py-16 lg:py-24 bg-[#faf9f5]">
            <div className="wrap space-y-11">
              <div className="max-w-2xl space-y-3">
                <div className="caption-upper text-[#6c6a64]">
                  01 · PRODUCTS
                </div>
                <h2 className="display-lg text-[#141413]">
                  少而精的自研软件矩阵
                </h2>
                <p className="text-[16px] leading-[1.55] text-[#3d3d3a]">
                  不堆砌无关功能，不打包数百 MB
                  的浏览器内核。每款工具都在后台安静待命，需要时毫秒响应。
                </p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                {products.map((product, idx) => {
                  const status = STATUS_DOT[product.status]
                  const colSpan =
                    products.length === 5
                      ? idx < 2
                        ? "lg:col-span-6"
                        : "lg:col-span-4"
                      : products.length === 4
                        ? "lg:col-span-6"
                        : products.length === 3
                          ? idx === 0
                            ? "lg:col-span-5"
                            : idx === 1
                              ? "lg:col-span-4"
                              : "lg:col-span-3"
                          : "lg:col-span-6"

                  return (
                    <article
                      key={product.id}
                      className={`${colSpan} rounded-[12px] bg-[#efe9de] hover:bg-[#e8e0d2] border border-transparent hover:border-[#d6cdc4] transition-colors p-8 flex flex-col justify-between gap-6 min-h-[272px]`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-2 text-[13px] font-medium text-[#141413]">
                          <span
                            className={`h-[7px] w-[7px] rounded-full ${status.colorClass}`}
                          />
                          <span>{status.label}</span>
                        </span>
                        <span className="tabular-mono text-xs text-[#6c6a64]">
                          {product.latest_version || product.status}
                        </span>
                      </div>

                      <div className="space-y-2.5">
                        <h3 className="display-sm text-[#141413]">
                          {product.name}
                        </h3>
                        <p className="text-[14px] leading-[1.6] text-[#3d3d3a]">
                          {product.summary}
                        </p>
                      </div>

                      <div className="pt-4 border-t border-[#e6dfd8] flex items-center justify-between gap-3 tabular-mono text-xs text-[#6c6a64]">
                        <span className="truncate">
                          {product.platforms.join(" · ") || "Open Source"}
                        </span>
                        <div className="flex items-center gap-3 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedProductSlug(product.slug)
                              document
                                .getElementById("windows")
                                ?.scrollIntoView({ behavior: "smooth" })
                            }}
                            className="hover:text-[#141413] transition-colors"
                          >
                            预览
                          </button>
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
                            详情 →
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
            className="py-20 lg:py-24 bg-[#f5f0e8] border-y border-[#e6dfd8]"
          >
            <div className="wrap space-y-11">
              <div className="max-w-2xl space-y-3">
                <div className="caption-upper text-[#cc785c]">
                  02 · PRODUCT CLARITY
                </div>
                <h2 className="display-lg text-[#141413]">
                  让真实软件界面直接说话
                </h2>
                <p className="text-[16px] leading-[1.55] text-[#3d3d3a]">
                  切换下方任意作品标签，直接体验各项目的交互窗口、核心能力与工程基线。
                </p>
              </div>

              <ProductPlayground
                products={products}
                selectedSlug={selectedProductSlug}
                onSelectSlug={setSelectedProductSlug}
              />
            </div>
          </section>

          {/* Band 4: 深炭黑技术架构与代码块卡 (product-mockup-dark) */}
          <section id="architecture" className="py-20 lg:py-24 bg-[#faf9f5]">
            <div className="wrap">
              <ArchitectureCodeBand
                onOpenPalette={() => setPaletteOpen(true)}
                latestVersion={flagship?.latest_version || "v0.2.4"}
              />
            </div>
          </section>

          {/* Band 5: 文章与随笔 (奶油画布左排细线 + 暖米色右卡) */}
          <section id="writing" className="pb-20 lg:pb-24 bg-[#faf9f5]">
            <div className="wrap space-y-11">
              <div className="max-w-2xl space-y-3">
                <div className="caption-upper text-[#6c6a64]">
                  04 · WRITING &amp; JOURNAL
                </div>
                <h2 className="display-lg text-[#141413]">文章与开发随笔</h2>
              </div>

              <WritingSection
                articles={articles}
                notes={notes}
                activePost={activePost}
                onOpenPost={(post) => setActivePost(post)}
                onClosePost={() => setActivePost(null)}
              />
            </div>
          </section>

          {/* Band 6: 全幅陶土珊瑚红开源召唤带 (callout-band-coral #cc785c) */}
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
                      <span>体验 ZephBar {flagship.latest_version}</span>
                      <span aria-hidden="true">↗</span>
                    </a>
                  )}
                </div>
              </div>
            </div>
          </section>
        </main>

        {/* Band 7: 暖炭黑页脚 (footer-dark) */}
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
