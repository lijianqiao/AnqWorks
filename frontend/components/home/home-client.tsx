/**
 * 前台首页交互装配壳（HomeClient）
 *
 * 编排 5 大 Light Precision Studio 节奏区块：
 * 01 Hero 首屏（100svh，左 7 列 E2 遮罩斜切大标题 + 行动按钮；右 5 列无框 3D 交互热区；底部 3 款作品极简索引条）
 * 过渡 E5 亮黄速率感应跑马灯
 * 02 全宽森林绿 3D 滚动拆解 + E3/E4B Bento 聚光发丝网格（100svh）
 * 03 E3/E6 作品切换与 ZephBar 实时微缩沙盒
 * 04 瑞士无框长文索引（右侧抽屉阅读）+ 动态随笔时间轴
 * 05 森林绿巨型 ANQWORKS 字标页脚
 *
 * 全局挂载：Lenis 平滑滚动、单一 WebGL 3D 运镜层、0ms 瞬开 `⌘K` 面板。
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
import { MagneticButton } from "@/components/motion/magnetic-button"
import { VelocityMarquee } from "@/components/motion/velocity-marquee"
import { SpotlightBento } from "@/components/motion/spotlight-bento"
import { Global3DWrapper } from "@/components/three/global-3d-wrapper"
import { StaticSculptureFallback } from "@/components/three/static-sculpture-fallback"
import { ProductPlayground } from "@/components/sandbox/product-playground"
import { WritingSection } from "@/components/content/writing-section"

interface HomeClientProps {
  profile: SiteProfile
  products: Product[]
  posts: Post[]
}

export function HomeClient({ profile, products, posts }: HomeClientProps) {
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [drawerPost, setDrawerPost] = useState<Post | null>(null)

  const articles = posts.filter((p) => p.kind === "article")
  const notes = posts.filter((p) => p.kind === "note")
  const flagship = products[0]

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
      <div className="relative min-h-screen bg-[#F5F5F2] text-[#0A5D3A]">
        <TranslucentNav
          onOpenPalette={() => setPaletteOpen(true)}
          primaryCtaHref={flagship?.download_url || "#sandbox"}
          primaryCtaLabel={
            flagship ? `下载 ${flagship.name}` : "浏览作品"
          }
        />

        {/* 单一全屏透明 3D 运镜画布（仅桌面端且未开启减少动态效果时挂载） */}
        <Global3DWrapper />

        <main>
          {/* 01 Hero 首屏 */}
          <section
            id="hero"
            className="relative min-h-[100svh] pt-24 pb-10 flex flex-col justify-between dot-matrix-light"
          >
            <div className="wrap my-auto py-8 lg:py-12">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
                {/* 左 7 列：E2 遮罩斜切主标题与双动作 */}
                <div className="lg:col-span-7 relative z-20 space-y-7">
                  <div className="inline-flex items-center gap-2.5 rounded-full border border-[#0A5D3A]/15 bg-white/80 px-3.5 py-1.5 text-xs">
                    <span className="h-2 w-2 rounded-full bg-[#FF5A1E]" />
                    <span className="tabular-mono font-semibold text-[#0A5D3A]">
                      {profile.status_text || "BUILDING NATIVE TOOLS"}
                    </span>
                  </div>

                  <h1 className="text-[clamp(2.65rem,6.2vw,5.4rem)] font-bold leading-[1.02] tracking-[-0.045em] text-[#0A5D3A]">
                    <SplitReveal
                      lines={["精密工具，", "克制而锋利。"]}
                      accentIndex={1}
                    />
                  </h1>

                  <p className="max-w-xl text-base sm:text-[17px] leading-[1.75] text-[#234235]">
                    {profile.headline}
                  </p>

                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <MagneticButton
                      href="#sandbox"
                      className="h-12 px-6 rounded-xl bg-[#FF5A1E] hover:bg-[#E5480E] text-white inline-flex items-center gap-2 text-sm font-semibold"
                    >
                      <span>体验实时沙盒</span>
                      <span aria-hidden="true">↓</span>
                    </MagneticButton>

                    <MagneticButton
                      href="#writing"
                      className="h-12 px-6 rounded-xl border border-[#0A5D3A]/20 bg-white/85 hover:border-[#0A5D3A] text-[#0A5D3A] inline-flex items-center gap-2 text-sm font-semibold"
                    >
                      <span>阅读开发随笔</span>
                    </MagneticButton>
                  </div>
                </div>

                {/* 右 5 列：3D 雕塑交互热区（桌面端透明承接全屏 Canvas，小屏显示静态降级图） */}
                <div className="lg:col-span-5 relative z-20">
                  <div
                    data-stage-hitbox="3d"
                    className="hidden lg:flex h-[460px] w-full items-end justify-end pb-2 pr-2 cursor-grab active:cursor-grabbing"
                    aria-label="3D 精密硬件可拖拽区域"
                  >
                    <span className="tabular-mono text-[11px] tracking-[0.08em] text-[#5C7469]">
                      CNC-01 · 拖动旋转 / 向下滚动拆解
                    </span>
                  </div>
                  <div className="lg:hidden">
                    <StaticSculptureFallback variant="hero" />
                  </div>
                </div>
              </div>
            </div>

            {/* 首屏底部停靠：3 款作品极简瑞士索引条（带实体浅色底条防止滚动时 3D 穿插文字） */}
            <div className="relative z-30 bg-[#F5F5F2]/92 backdrop-blur-xs border-t border-[#0A5D3A]/14">
              <div className="wrap py-5">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 sm:gap-8">
                  {products.slice(0, 3).map((product, index) => (
                    <Link
                      key={product.id}
                      href={`/products/${product.slug}`}
                      className="group flex items-baseline justify-between gap-4 py-1"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="tabular-mono text-[11px] text-[#5C7469]">
                            0{index + 1}
                          </span>
                          <span className="text-[15px] font-bold tracking-[-0.02em] text-[#0A5D3A] group-hover:text-[#FF5A1E] transition-colors">
                            {product.name}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-[#5C7469] truncate">
                          {product.summary}
                        </p>
                      </div>
                      <span className="tabular-mono text-[11px] font-semibold text-[#0A5D3A] shrink-0">
                        {product.latest_version || product.status.toUpperCase()}
                      </span>
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* E5 速率感应亮黄跑马灯 */}
          <VelocityMarquee />

          {/* 02 全宽森林绿 3D 滚动拆解 + Bento 聚光区 */}
          <section
            id="choreo"
            className="relative min-h-[100svh] bg-[#0A5D3A] text-[#F5F5F2] py-20 lg:py-28 flex items-center dot-matrix-dark"
          >
            <div className="wrap relative z-20">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-10 items-center">
                {/* 左 6 列：3D 拆解停泊热区（桌面端由全屏 Canvas 运镜至此并拆解露出橘红核心） */}
                <div className="lg:col-span-6 space-y-6">
                  <div className="space-y-3">
                    <span className="inline-block tabular-mono text-[11px] font-bold tracking-[0.1em] px-2.5 py-1 rounded bg-[#E1F45B] text-[#0A5D3A]">
                      02 · ENGINEERING SPEC
                    </span>
                    <h2 className="text-[clamp(2rem,3.8vw,3rem)] font-bold leading-[1.08] tracking-[-0.03em] text-[#F5F5F2]">
                      去掉冗余壳层，
                      <br />
                      只留精密内核。
                    </h2>
                  </div>

                  <div
                    data-stage-hitbox="3d"
                    className="hidden lg:flex h-[390px] w-full items-end pb-2 cursor-grab active:cursor-grabbing"
                    aria-label="3D 拆解状态交互区域"
                  >
                    <span className="tabular-mono text-[11px] tracking-[0.08em] text-[#E1F45B] bg-[#063E26]/85 border border-[#E1F45B]/25 px-2.5 py-1 rounded">
                      EXPLODED AXIS · CORE EXPOSED
                    </span>
                  </div>

                  <div className="lg:hidden">
                    <StaticSculptureFallback variant="choreo" />
                  </div>
                </div>

                {/* 右 6 列：E4B 聚光发丝 + E3 点击共享形变 Bento 网格 */}
                <div className="lg:col-span-6">
                  <SpotlightBento />
                </div>
              </div>
            </div>
          </section>

          {/* 03 作品切换与实时微缩沙盒 */}
          <section
            id="sandbox"
            className="relative z-20 bg-[#F5F5F2] py-20 lg:py-28 border-b border-[#0A5D3A]/14"
          >
            <div className="wrap space-y-10">
              <div className="max-w-2xl space-y-3">
                <span className="tabular-mono text-xs font-bold uppercase tracking-[0.1em] text-[#FF5A1E]">
                  03 · INTERACTIVE PLAYGROUND
                </span>
                <h2 className="text-[clamp(2rem,3.8vw,3rem)] font-bold leading-[1.08] tracking-[-0.03em] text-[#0A5D3A]">
                  不靠空话，直接上手试。
                </h2>
              </div>

              <ProductPlayground products={products} />
            </div>
          </section>

          {/* 04 瑞士无框长文索引与动态随笔 */}
          <section
            id="writing"
            className="relative z-20 bg-[#F5F5F2] py-20 lg:py-28"
          >
            <div className="wrap space-y-12">
              <div className="max-w-2xl space-y-3">
                <span className="tabular-mono text-xs font-bold uppercase tracking-[0.1em] text-[#0A5D3A]">
                  04 · WRITING &amp; LOGBOOK
                </span>
                <h2 className="text-[clamp(2rem,3.8vw,3rem)] font-bold leading-[1.08] tracking-[-0.03em] text-[#0A5D3A]">
                  文章与工程随笔
                </h2>
              </div>

              <WritingSection
                articles={articles}
                notes={notes}
                activePost={drawerPost}
                onOpenPost={(post) => setDrawerPost(post)}
                onClosePost={() => setDrawerPost(null)}
              />
            </div>
          </section>
        </main>

        <MonumentalFooter profile={profile} products={products} />

        {/* 0ms 瞬开快捷命令面板 */}
        <CommandPalette
          open={paletteOpen}
          onClose={() => setPaletteOpen(false)}
          products={products}
          posts={posts}
          onSelectPost={(post) => setDrawerPost(post)}
        />
      </div>
    </LenisProvider>
  )
}
