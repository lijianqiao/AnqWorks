/**
 * 暖奶油毛玻璃顶栏（top-nav，严格对齐 frontend/DESIGN.md v2.0.0）
 *
 * 规范：
 * - 固定 64px 高度，`rgba(250, 249, 245, 0.88)` + `blur(12px)` + `#ebe6df` 底边细线；
 * - 中间导航收敛为整齐对称的 3 项两字中文（`作品 · 演示 · 写作`），配滚动跟随的暖米色胶囊底托（`#efe9de` + 珊瑚红微圆点），
 *   私密「后台」入口统一收回页脚与 `⌘K`；
 * - 右侧：暖米色 `⌘K` + GitHub 主页图标（新开页）+ 可选子页主按钮；底部叠 1.5px 珊瑚红阅读进度细线。
 */
"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { motion, useReducedMotion, useScroll, useSpring } from "motion/react"
import { SPRING_PRECISION } from "@/lib/motion-tokens"
import { BrandLogo } from "./brand-logo"

interface TranslucentNavProps {
  onOpenPalette?: () => void
  primaryCtaHref?: string
  primaryCtaLabel?: string
  githubUrl?: string
}

const NAV_ITEMS = [
  { id: "products", label: "作品", href: "/#products" },
  { id: "windows", label: "演示", href: "/#windows" },
  { id: "writing", label: "写作", href: "/#writing" },
] as const

type SectionId = (typeof NAV_ITEMS)[number]["id"]

export function TranslucentNav({
  onOpenPalette,
  primaryCtaHref,
  primaryCtaLabel,
  githubUrl = "https://github.com/lijianqiao",
}: TranslucentNavProps) {
  const showPrimaryCta = Boolean(primaryCtaHref && primaryCtaLabel)
  const isExternal = primaryCtaHref?.startsWith("http") ?? false
  const reducedMotion = useReducedMotion()
  const [activeSection, setActiveSection] = useState<SectionId | null>(null)
  const [hoveredSection, setHoveredSection] = useState<SectionId | null>(null)

  const { scrollYProgress } = useScroll()
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 260,
    damping: 32,
    restDelta: 0.001,
  })

  // 滚动跟随高亮当前所在区块（在首屏顶部时保持无高亮留白）
  useEffect(() => {
    function updateActiveSection() {
      if (window.scrollY < 260) {
        setActiveSection(null)
        return
      }
      const probeY = window.scrollY + 220
      let current: SectionId | null = null
      for (const item of NAV_ITEMS) {
        const el = document.getElementById(item.id)
        if (el && el.offsetTop <= probeY) {
          current = item.id
        }
      }
      setActiveSection(current)
    }

    updateActiveSection()
    window.addEventListener("scroll", updateActiveSection, { passive: true })
    window.addEventListener("resize", updateActiveSection)
    return () => {
      window.removeEventListener("scroll", updateActiveSection)
      window.removeEventListener("resize", updateActiveSection)
    }
  }, [])

  const highlightedId = hoveredSection ?? activeSection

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
          onPointerLeave={() => setHoveredSection(null)}
          className="hidden md:inline-flex items-center gap-1 rounded-full border border-[#ebe6df] bg-[#faf9f5]/75 p-1"
        >
          {NAV_ITEMS.map((item) => {
            const isHighlighted = highlightedId === item.id
            const isCurrent = activeSection === item.id
            return (
              <Link
                key={item.id}
                href={item.href}
                onPointerEnter={() => setHoveredSection(item.id)}
                className={`relative px-4 py-1.5 rounded-full text-[13.5px] font-medium transition-colors ${
                  isHighlighted || isCurrent
                    ? "text-[#141413]"
                    : "text-[#6c6a64] hover:text-[#141413]"
                }`}
              >
                {isHighlighted && (
                  <motion.span
                    layoutId={reducedMotion ? undefined : "nav-active-pill"}
                    transition={SPRING_PRECISION}
                    className="absolute inset-0 rounded-full bg-[#efe9de]"
                  />
                )}
                <span className="relative z-10 inline-flex items-center gap-1.5">
                  {isCurrent && (
                    <span
                      aria-hidden="true"
                      className="h-1.5 w-1.5 rounded-full bg-[#cc785c]"
                    />
                  )}
                  <span>{item.label}</span>
                </span>
              </Link>
            )
          })}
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

          {showPrimaryCta && primaryCtaHref && primaryCtaLabel && (
            isExternal ? (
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
            )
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
