/**
 * 暖奶油毛玻璃顶栏（top-nav，严格对齐 frontend/DESIGN.md v2.0.0）
 *
 * 规范：
 * - 固定 64px 高度，`rgba(250, 249, 245, 0.88)` + `blur(12px)` + `#ebe6df` 底边细线；
 * - 左：珊瑚红品牌圆点 + `AnqWorks`；中：4 项简洁导航；右：暖米色 `⌘K` + 40px 高 `8px` 圆角珊瑚红主 CTA；
 * - 移动端隐藏中间导航，确保 390px/320px 零换行溢出。
 */
"use client"

import Link from "next/link"

interface TranslucentNavProps {
  onOpenPalette?: () => void
  primaryCtaHref?: string
  primaryCtaLabel?: string
}

export function TranslucentNav({
  onOpenPalette,
  primaryCtaHref = "/#download",
  primaryCtaLabel = "下载 ZephBar",
}: TranslucentNavProps) {
  const isExternal = primaryCtaHref.startsWith("http")

  return (
    <header className="nav-chrome sticky top-0 z-40 h-16">
      <div className="wrap h-full flex items-center justify-between gap-4">
        <Link
          href="/"
          className="inline-flex items-center gap-2.5 text-[#141413] text-[16px] font-medium tracking-[-0.02em] shrink-0"
        >
          <span
            aria-hidden="true"
            className="inline-block h-2.5 w-2.5 rounded-full bg-[#cc785c]"
          />
          <span>AnqWorks</span>
        </Link>

        <nav
          aria-label="主导航"
          className="hidden md:flex items-center gap-7 text-[14px] text-[#3d3d3a]"
        >
          <Link href="/#products" className="hover:text-[#141413] transition-colors">
            作品
          </Link>
          <Link href="/#windows" className="hover:text-[#141413] transition-colors">
            软件界面
          </Link>
          <Link
            href="/#architecture"
            className="hover:text-[#141413] transition-colors"
          >
            工程架构
          </Link>
          <Link href="/#writing" className="hover:text-[#141413] transition-colors">
            文章与随笔
          </Link>
          <Link href="/admin" className="hover:text-[#141413] transition-colors">
            后台
          </Link>
        </nav>

        <div className="flex items-center gap-2.5 shrink-0">
          {onOpenPalette && (
            <button
              type="button"
              onClick={onOpenPalette}
              aria-label="打开快捷指令面板"
              className="press-btn h-9 px-3 rounded-[8px] border border-[#e6dfd8] bg-[#efe9de] hover:bg-[#e8e0d2] text-[#6c6a64] hover:text-[#141413] inline-flex items-center text-xs tabular-mono font-medium"
            >
              ⌘K
            </button>
          )}

          {isExternal ? (
            <a
              href={primaryCtaHref}
              target="_blank"
              rel="noopener noreferrer"
              className="press-btn h-10 px-4 sm:px-5 rounded-[8px] bg-[#cc785c] hover:bg-[#a9583e] text-white inline-flex items-center gap-1.5 text-[14px] font-medium whitespace-nowrap"
            >
              <span>{primaryCtaLabel}</span>
            </a>
          ) : (
            <Link
              href={primaryCtaHref}
              className="press-btn h-10 px-4 sm:px-5 rounded-[8px] bg-[#cc785c] hover:bg-[#a9583e] text-white inline-flex items-center gap-1.5 text-[14px] font-medium whitespace-nowrap"
            >
              <span>{primaryCtaLabel}</span>
            </Link>
          )}
        </div>
      </div>
    </header>
  )
}
