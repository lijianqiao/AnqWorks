/**
 * 暖奶油毛玻璃顶栏（top-nav，严格对齐 frontend/DESIGN.md v2.0.0）
 *
 * 规范：
 * - 固定 64px 高度，`rgba(250, 249, 245, 0.88)` + `blur(12px)` + `#ebe6df` 底边细线；
 * - 底部叠加 1.5px 陶土珊瑚红（`#cc785c`）GPU 合成层滚动进度细线（顶栏静止在页顶时不可见）；
 * - 左：AnqWorks 几何 Logo；中：简洁导航；右：暖米色 `⌘K` + GitHub 主页图标（新开页）+ 珊瑚红主按钮。
 */
"use client"

import Link from "next/link"
import { motion, useReducedMotion, useScroll, useSpring } from "motion/react"
import { BrandLogo } from "./brand-logo"

interface TranslucentNavProps {
  onOpenPalette?: () => void
  primaryCtaHref?: string
  primaryCtaLabel?: string
  githubUrl?: string
}

export function TranslucentNav({
  onOpenPalette,
  primaryCtaHref = "/#products",
  primaryCtaLabel = "浏览作品",
  githubUrl = "https://github.com/lijianqiao",
}: TranslucentNavProps) {
  const isExternal = primaryCtaHref.startsWith("http")
  const reducedMotion = useReducedMotion()
  const { scrollYProgress } = useScroll()
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 260,
    damping: 32,
    restDelta: 0.001,
  })

  return (
    <header className="nav-chrome sticky top-0 z-40 h-16">
      <div className="wrap h-full flex items-center justify-between gap-4">
        <Link
          href="/"
          className="inline-flex items-center gap-2.5 text-[#141413] text-[16px] font-medium tracking-[-0.02em] shrink-0"
        >
          <BrandLogo size={26} variant="dark" />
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

        <div className="flex items-center gap-2 shrink-0">
          {onOpenPalette && (
            <button
              type="button"
              onClick={onOpenPalette}
              aria-label="打开快捷指令面板"
              title="快捷指令 (⌘K)"
              className="press-btn h-9 px-3 rounded-[8px] border border-[#e6dfd8] bg-[#efe9de] hover:bg-[#e8e0d2] text-[#6c6a64] hover:text-[#141413] inline-flex items-center text-xs tabular-mono font-medium"
            >
              ⌘K
            </button>
          )}

          <a
            href={githubUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="访问 lijianqiao 的 GitHub 主页"
            title="GitHub (@lijianqiao)"
            className="press-btn h-9 w-9 rounded-[8px] border border-[#e6dfd8] bg-[#efe9de] hover:bg-[#e8e0d2] text-[#141413] inline-flex items-center justify-center"
          >
            <svg
              width="17"
              height="17"
              viewBox="0 0 24 24"
              fill="currentColor"
              aria-hidden="true"
            >
              <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" />
            </svg>
          </a>

          {isExternal ? (
            <a
              href={primaryCtaHref}
              target="_blank"
              rel="noopener noreferrer"
              className="press-btn h-9 sm:h-10 px-3.5 sm:px-5 rounded-[8px] bg-[#cc785c] hover:bg-[#a9583e] text-white inline-flex items-center gap-1.5 text-[13px] sm:text-[14px] font-medium whitespace-nowrap"
            >
              <span>{primaryCtaLabel}</span>
            </a>
          ) : (
            <Link
              href={primaryCtaHref}
              className="press-btn h-9 sm:h-10 px-3.5 sm:px-5 rounded-[8px] bg-[#cc785c] hover:bg-[#a9583e] text-white inline-flex items-center gap-1.5 text-[13px] sm:text-[14px] font-medium whitespace-nowrap"
            >
              <span>{primaryCtaLabel}</span>
            </Link>
          )}
        </div>
      </div>

      {/* 1.5px 陶土珊瑚红阅读进度细线（纯 GPU scaleX） */}
      {!reducedMotion && (
        <motion.div
          aria-hidden="true"
          style={{ scaleX: smoothProgress }}
          className="absolute bottom-0 left-0 right-0 h-[1.5px] bg-[#cc785c] origin-left pointer-events-none"
        />
      )}
    </header>
  )
}
