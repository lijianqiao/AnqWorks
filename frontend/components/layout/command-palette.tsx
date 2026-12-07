/**
 * 0ms 瞬开全局快捷指令面板（command-palette-dialog，对齐 DESIGN.md v2.0.0）
 *
 * 规范：
 * - 严禁添加开关过渡动画，严格 0ms 瞬开瞬关；
 * - 表面采用 `#faf9f5` 暖奶油纸白 + `1px solid #e6dfd8` + `16px` 圆角 + `0 20px 48px rgba(20, 20, 19, 0.12)`；
 * - 选中行采用 `#e8e0d2`（surface-cream-strong），支持全键盘 `↑` / `↓` / `Enter` / `ESC`。
 */
"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import type { Post, Product } from "@/lib/types"

interface PaletteEntry {
  id: string
  group: "导航" | "作品" | "文章与随笔"
  title: string
  meta: string
  keywords: string
  action: () => void
}

interface CommandPaletteProps {
  open: boolean
  onClose: () => void
  products: Product[]
  posts: Post[]
  onSelectPost?: (post: Post) => void
}

export function CommandPalette({
  open,
  onClose,
  products,
  posts,
  onSelectPost,
}: CommandPaletteProps) {
  const router = useRouter()
  const inputRef = useRef<HTMLInputElement | null>(null)
  const [query, setQuery] = useState("")
  const [activeIndex, setActiveIndex] = useState(0)

  const entries = useMemo<PaletteEntry[]>(() => {
    const navEntries: PaletteEntry[] = [
      {
        id: "nav-products",
        group: "导航",
        title: "自研软件产品矩阵",
        meta: "#products",
        keywords: "products software 作品 软件",
        action: () => {
          onClose()
          const el = document.getElementById("products")
          if (el) el.scrollIntoView({ behavior: "smooth" })
          else router.push("/#products")
        },
      },
      {
        id: "nav-windows",
        group: "导航",
        title: "ZephBar 真实交互窗口",
        meta: "#windows",
        keywords: "windows sandbox zephbar 沙盒 窗口",
        action: () => {
          onClose()
          const el = document.getElementById("windows")
          if (el) el.scrollIntoView({ behavior: "smooth" })
          else router.push("/#windows")
        },
      },
      {
        id: "nav-architecture",
        group: "导航",
        title: "工程架构与代码窗口",
        meta: "#architecture",
        keywords: "architecture rust code 架构 代码",
        action: () => {
          onClose()
          const el = document.getElementById("architecture")
          if (el) el.scrollIntoView({ behavior: "smooth" })
          else router.push("/#architecture")
        },
      },
      {
        id: "nav-writing",
        group: "导航",
        title: "文章与开发随笔",
        meta: "#writing",
        keywords: "article note writing 文章 随笔",
        action: () => {
          onClose()
          const el = document.getElementById("writing")
          if (el) el.scrollIntoView({ behavior: "smooth" })
          else router.push("/#writing")
        },
      },
      {
        id: "nav-admin",
        group: "导航",
        title: "单人管理后台",
        meta: "/admin",
        keywords: "admin cms 后台 登录",
        action: () => {
          onClose()
          router.push("/admin")
        },
      },
    ]

    const productEntries: PaletteEntry[] = products.map((p) => ({
      id: `prod-${p.id}`,
      group: "作品",
      title: p.name,
      meta: p.latest_version || p.status.toUpperCase(),
      keywords: `${p.name} ${p.slug} ${p.summary} ${p.platforms.join(" ")}`,
      action: () => {
        onClose()
        router.push(`/products/${p.slug}`)
      },
    }))

    const postEntries: PaletteEntry[] = posts.map((post) => ({
      id: `post-${post.id}`,
      group: "文章与随笔",
      title: post.title,
      meta: post.kind === "article" ? "ARTICLE" : "NOTE",
      keywords: `${post.title} ${post.slug} ${post.tags.join(" ")}`,
      action: () => {
        onClose()
        if (onSelectPost) {
          onSelectPost(post)
        } else {
          router.push(`/posts/${post.slug}`)
        }
      },
    }))

    return [...productEntries, ...postEntries, ...navEntries]
  }, [onClose, onSelectPost, posts, products, router])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return entries
    return entries.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.meta.toLowerCase().includes(q) ||
        item.keywords.toLowerCase().includes(q)
    )
  }, [entries, query])

  useEffect(() => {
    if (!open) return
    inputRef.current?.focus()
    const prevHtmlOverflow = document.documentElement.style.overflow
    const prevBodyOverflow = document.body.style.overflow
    document.documentElement.style.overflow = "hidden"
    document.body.style.overflow = "hidden"
    return () => {
      document.documentElement.style.overflow = prevHtmlOverflow
      document.body.style.overflow = prevBodyOverflow
    }
  }, [open])

  const safeActiveIndex =
    filtered.length === 0 ? 0 : Math.min(activeIndex, filtered.length - 1)

  if (!open) return null

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Escape") {
      e.preventDefault()
      onClose()
      return
    }
    if (e.key === "ArrowDown") {
      e.preventDefault()
      setActiveIndex((prev) =>
        filtered.length ? (prev + 1) % filtered.length : 0
      )
      return
    }
    if (e.key === "ArrowUp") {
      e.preventDefault()
      setActiveIndex((prev) =>
        filtered.length ? (prev - 1 + filtered.length) % filtered.length : 0
      )
      return
    }
    if (e.key === "Enter" && filtered[safeActiveIndex]) {
      e.preventDefault()
      filtered[safeActiveIndex].action()
    }
  }

  return (
    <div
      data-lenis-prevent
      className="fixed inset-0 z-[70] flex items-start justify-center bg-[#141413]/35 backdrop-blur-[3px] pt-[12vh] px-4 overscroll-contain"
      onClick={onClose}
      onKeyDown={handleKeyDown}
      role="dialog"
      aria-modal="true"
      aria-label="全局快捷指令面板"
    >
      <div
        data-lenis-prevent
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[560px] overflow-hidden rounded-[16px] border border-[#e6dfd8] bg-[#faf9f5] text-[#141413] shadow-[0_20px_48px_rgba(20,20,19,0.12)]"
      >
        <div className="flex items-center gap-3 border-b border-[#e6dfd8] px-4 py-3.5">
          <span className="tabular-mono text-xs font-medium text-[#cc785c]">
            &gt;_
          </span>
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setActiveIndex(0)
            }}
            placeholder="搜索作品、文章或直达区块..."
            className="w-full bg-transparent text-sm text-[#141413] placeholder:text-[#8e8b82] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="tabular-mono text-[11px] px-2 py-0.5 rounded-[6px] border border-[#e6dfd8] bg-[#efe9de] text-[#6c6a64] hover:text-[#141413]"
          >
            ESC
          </button>
        </div>

        <div
          data-lenis-prevent
          className="max-h-[340px] overflow-y-auto overscroll-contain anq-scroll p-2"
        >
          {filtered.length === 0 ? (
            <div className="py-10 text-center text-xs text-[#6c6a64]">
              无匹配项
            </div>
          ) : (
            filtered.map((item, idx) => {
              const selected = idx === safeActiveIndex
              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={item.action}
                  className={`w-full flex items-center justify-between gap-4 rounded-[8px] px-3 py-2.5 text-left ${
                    selected
                      ? "bg-[#e8e0d2] text-[#141413]"
                      : "text-[#3d3d3a] hover:bg-[#f5f0e8]"
                  }`}
                >
                  <div className="min-w-0 flex items-center gap-3">
                    <span className="tabular-mono text-[10px] uppercase tracking-[0.06em] text-[#6c6a64] shrink-0 w-16">
                      {item.group}
                    </span>
                    <span className="truncate text-sm font-medium">
                      {item.title}
                    </span>
                  </div>
                  <span className="tabular-mono text-[11px] text-[#6c6a64] shrink-0">
                    {item.meta}
                  </span>
                </button>
              )
            })
          )}
        </div>

        <div className="flex items-center justify-between border-t border-[#e6dfd8] bg-[#f5f0e8] px-4 py-2.5 text-[11px] tabular-mono text-[#6c6a64]">
          <span>0MS INSTANT · ↑↓ 选择 · ENTER 跳转</span>
          <span>AnqWorks</span>
        </div>
      </div>
    </div>
  )
}
