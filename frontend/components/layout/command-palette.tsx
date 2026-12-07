/**
 * 0ms 瞬开全局快捷面板（CommandPalette）
 *
 * 设计铁律（docs/frontend-design.md §4.3）：
 * - 每天触发高频快捷键 `Cmd+K` / `Ctrl+K` 严禁任何开关过渡动画，确保 0ms 瞬开瞬关；
 * - 支持实时模糊检索作品、长文、随笔与页面锚点，键盘 `↑` / `↓` / `Enter` / `ESC` 全程可控；
 * - 选中行采用亮黄 `#E1F45B` 配深森林绿 `#0A5D3A` 高对比反色呈现。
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
        id: "nav-choreo",
        group: "导航",
        title: "3D 拆解与硬件指标",
        meta: "#choreo",
        keywords: "3d choreo bento rust 拆解",
        action: () => {
          onClose()
          const el = document.getElementById("choreo")
          if (el) el.scrollIntoView({ behavior: "smooth" })
          else router.push("/#choreo")
        },
      },
      {
        id: "nav-sandbox",
        group: "导航",
        title: "作品切换与 ZephBar 沙盒",
        meta: "#sandbox",
        keywords: "sandbox zephbar 沙盒 产品 下载",
        action: () => {
          onClose()
          const el = document.getElementById("sandbox")
          if (el) el.scrollIntoView({ behavior: "smooth" })
          else router.push("/#sandbox")
        },
      },
      {
        id: "nav-writing",
        group: "导航",
        title: "文章与动态随笔",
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
    if (!q) return entries.slice(0, 10)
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
      className="fixed inset-0 z-50 flex items-start justify-center bg-[#063E26]/55 pt-[12vh] px-4"
      onClick={onClose}
      onKeyDown={handleKeyDown}
      role="dialog"
      aria-modal="true"
      aria-label="全局快捷命令面板"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl overflow-hidden rounded-2xl border border-[#0A5D3A]/25 bg-white shadow-2xl"
      >
        <div className="flex items-center gap-3 border-b border-[#0A5D3A]/14 px-4 py-3.5">
          <span className="tabular-mono text-xs font-bold text-[#FF5A1E]">
            &gt;_
          </span>
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setActiveIndex(0)
            }}
            placeholder="搜索作品、文章或直达路径..."
            className="w-full bg-transparent text-sm text-[#0A5D3A] placeholder:text-[#5C7469] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="tabular-mono text-[11px] px-2 py-0.5 rounded bg-[#EAEAE4] text-[#0A5D3A]"
          >
            ESC
          </button>
        </div>

        <div className="max-h-[360px] overflow-y-auto p-2">
          {filtered.length === 0 ? (
            <div className="py-10 text-center text-xs text-[#5C7469]">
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
                  className={`w-full flex items-center justify-between gap-4 rounded-xl px-3.5 py-2.5 text-left ${
                    selected
                      ? "bg-[#E1F45B] text-[#0A5D3A]"
                      : "text-[#234235] hover:bg-[#F5F5F2]"
                  }`}
                >
                  <div className="min-w-0 flex items-center gap-3">
                    <span className="tabular-mono text-[10px] uppercase tracking-[0.06em] opacity-70 shrink-0 w-16">
                      {item.group}
                    </span>
                    <span className="truncate text-sm font-medium">
                      {item.title}
                    </span>
                  </div>
                  <span className="tabular-mono text-[11px] font-semibold shrink-0 opacity-80">
                    {item.meta}
                  </span>
                </button>
              )
            })
          )}
        </div>

        <div className="flex items-center justify-between border-t border-[#0A5D3A]/12 bg-[#F5F5F2] px-4 py-2 text-[11px] tabular-mono text-[#5C7469]">
          <span>↑↓ 选择 · ENTER 执行 · 0MS INSTANT</span>
          <span>ANQWORKS</span>
        </div>
      </div>
    </div>
  )
}
