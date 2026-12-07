/**
 * 单一半透明毛玻璃顶栏（TranslucentNav）
 *
 * 布局规则：
 * - 固定 64px 高度，左右内容严格对齐 `.wrap` 等边距边线；
 * - 左侧 AnqWorks 精密几何徽标；中间简洁导航（悬停 1px 下划线）；右侧磁吸 `⌘K` 与橘红主下载按钮；
 * - 移动端（< 768px）隐藏中间冗余导航项，仅保留徽标、`⌘K` 与主 CTA，保证 320px/390px 绝不换行溢出。
 */
"use client"

import Link from "next/link"
import { MagneticButton } from "@/components/motion/magnetic-button"

interface TranslucentNavProps {
  onOpenPalette?: () => void
  primaryCtaHref?: string
  primaryCtaLabel?: string
}

export function TranslucentNav({
  onOpenPalette,
  primaryCtaHref = "#sandbox",
  primaryCtaLabel = "下载 ZephBar",
}: TranslucentNavProps) {
  const isExternal = primaryCtaHref.startsWith("http")

  return (
    <header className="nav-chrome fixed top-0 inset-x-0 z-40 h-16">
      <div className="wrap h-full flex items-center justify-between gap-4">
        <Link
          href="/"
          className="inline-flex items-center gap-2.5 text-[#0A5D3A] font-bold tracking-[-0.03em] text-[15px] shrink-0"
        >
          <span
            aria-hidden="true"
            className="relative grid h-7 w-7 place-items-center rounded-[7px] bg-[#0A5D3A]"
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 16 16"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M3 12.5L7.4 3.5H9.2L13 12.5H10.9L10 10.2H6.1L5.1 12.5H3Z"
                fill="#E1F45B"
              />
              <circle cx="8.1" cy="8.2" r="1.4" fill="#FF5A1E" />
            </svg>
          </span>
          <span>AnqWorks</span>
        </Link>

        <nav
          aria-label="主导航"
          className="hidden md:flex items-center gap-7 text-[13.5px] font-medium text-[#234235]"
        >
          <Link href="/#choreo" className="u-link hover:text-[#0A5D3A]">
            3D 拆解
          </Link>
          <Link href="/#sandbox" className="u-link hover:text-[#0A5D3A]">
            作品沙盒
          </Link>
          <Link href="/#writing" className="u-link hover:text-[#0A5D3A]">
            文章与随笔
          </Link>
          <Link href="/admin" className="u-link hover:text-[#0A5D3A]">
            后台
          </Link>
        </nav>

        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          {onOpenPalette && (
            <MagneticButton
              onClick={onOpenPalette}
              strength={6}
              ariaLabel="打开快捷命令面板"
              className="h-9 px-2.5 sm:px-3 rounded-lg border border-[#0A5D3A]/20 bg-white/80 text-[#0A5D3A] hover:border-[#0A5D3A] inline-flex items-center gap-1.5 text-xs tabular-mono font-semibold"
            >
              <span>⌘K</span>
            </MagneticButton>
          )}

          <MagneticButton
            href={primaryCtaHref}
            target={isExternal ? "_blank" : undefined}
            rel={isExternal ? "noopener noreferrer" : undefined}
            strength={7}
            className="h-9 px-3.5 sm:px-4 rounded-lg bg-[#FF5A1E] hover:bg-[#E5480E] text-white inline-flex items-center gap-1.5 text-xs sm:text-[13px] font-semibold tracking-[-0.01em] whitespace-nowrap"
          >
            <span>{primaryCtaLabel}</span>
            <span aria-hidden="true">↗</span>
          </MagneticButton>
        </div>
      </div>
    </header>
  )
}
