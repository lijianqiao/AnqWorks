"use client"

/**
 * 产品文档中心响应式左侧目录树组件（含 `⌘K / Ctrl+K` 站内即时过滤）
 *
 * 实现流程：
 * 1. 按分类展示当前产品的所有已发布文档，全量使用 `--site-*` 变量自适应 10 套深浅风格；
 * 2. 顶部内置轻量筛选输入框，支持按标题、摘要与分类关键词即时过滤，支持 `⌘K / Ctrl+K` 聚焦与 `Esc` 清空；
 * 3. 移动端收起为折叠抽屉，点击文档后自动收起。
 */

import { useEffect, useMemo, useRef, useState } from "react"
import Link from "next/link"
import type { DocCategoryGroup } from "@/lib/product-site"
import { getSiteLink } from "@/lib/product-site"

interface DocsSidebarProps {
  groups: DocCategoryGroup[]
  currentDocSlug: string
  basePath: string
  previewQuery?: string
}

export function DocsSidebar({
  groups,
  currentDocSlug,
  basePath,
  previewQuery = "",
}: DocsSidebarProps) {
  const [openMobile, setOpenMobile] = useState(false)
  const [query, setQuery] = useState("")
  const desktopInputRef = useRef<HTMLInputElement | null>(null)
  const mobileInputRef = useRef<HTMLInputElement | null>(null)

  // 全局 Cmd/Ctrl + K 快速聚焦文档搜索框
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault()
        const isDesktop =
          typeof window !== "undefined" &&
          window.matchMedia("(min-width: 1024px)").matches
        if (isDesktop) {
          desktopInputRef.current?.focus()
          desktopInputRef.current?.select()
        } else {
          setOpenMobile(true)
          window.setTimeout(() => {
            mobileInputRef.current?.focus()
            mobileInputRef.current?.select()
          }, 30)
        }
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [])

  const trimmedQuery = query.trim().toLowerCase()

  const filteredGroups = useMemo(() => {
    if (!trimmedQuery) return groups
    return groups
      .map((group) => {
        const catMatched = group.category.toLowerCase().includes(trimmedQuery)
        const docs = catMatched
          ? group.docs
          : group.docs.filter(
              (d) =>
                d.title.toLowerCase().includes(trimmedQuery) ||
                d.summary.toLowerCase().includes(trimmedQuery) ||
                d.slug.toLowerCase().includes(trimmedQuery)
            )
        return { ...group, docs }
      })
      .filter((group) => group.docs.length > 0)
  }, [groups, trimmedQuery])

  function renderSearchBox(inputRef: React.RefObject<HTMLInputElement | null>) {
    return (
      <div className="relative mb-5">
        <input
          ref={inputRef}
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              setQuery("")
              e.currentTarget.blur()
            }
          }}
          placeholder="搜索文档…"
          aria-label="搜索当前产品文档"
          className="w-full h-9 pl-3 pr-14 rounded-[8px] border border-site-line bg-site-surface/70 focus:bg-site-bg text-[13px] text-site-ink placeholder:text-site-muted focus:outline-none focus:border-site-accent transition-colors"
        />
        {query ? (
          <button
            type="button"
            onClick={() => setQuery("")}
            aria-label="清空搜索"
            className="absolute right-2 top-1/2 -translate-y-1/2 px-1.5 py-0.5 text-[11px] text-site-muted hover:text-site-ink cursor-pointer"
          >
            ✕
          </button>
        ) : (
          <kbd className="pointer-events-none hidden lg:inline-flex items-center absolute right-2 top-1/2 -translate-y-1/2 px-1.5 py-0.5 rounded-[4px] border border-site-line bg-site-bg tabular-mono text-[10px] text-site-muted">
            Ctrl K
          </kbd>
        )}
      </div>
    )
  }

  const navContent = (
    <div className="space-y-6">
      {filteredGroups.length === 0 ? (
        <div className="px-2.5 py-4 text-[13px] text-site-muted space-y-2">
          <div>未找到包含「{query.trim()}」的文档</div>
          <button
            type="button"
            onClick={() => setQuery("")}
            className="text-site-accent hover:underline text-[12.5px] cursor-pointer"
          >
            清空筛选
          </button>
        </div>
      ) : (
        filteredGroups.map((group) => (
          <div key={group.category} className="space-y-2">
            <div className="tabular-mono text-[11px] uppercase tracking-[0.08em] text-site-muted px-2.5">
              {group.category}
            </div>
            <ul className="space-y-0.5">
              {group.docs.map((doc) => {
                const active = doc.slug === currentDocSlug
                return (
                  <li key={doc.id}>
                    <Link
                      href={`${getSiteLink(basePath, `/docs/${doc.slug}`)}${previewQuery}`}
                      onClick={() => setOpenMobile(false)}
                      className={`block px-2.5 py-1.5 rounded-[7px] text-[13.5px] leading-snug transition-colors ${
                        active
                          ? "bg-site-surface text-site-ink font-medium border-l-2 border-site-accent rounded-l-[2px]"
                          : "text-site-muted hover:text-site-ink hover:bg-site-surface/70"
                      }`}
                    >
                      {doc.title}
                    </Link>
                  </li>
                )
              })}
            </ul>
          </div>
        ))
      )}
    </div>
  )

  return (
    <>
      {/* 移动端折叠目录开关 */}
      <div className="lg:hidden mb-6">
        <button
          type="button"
          onClick={() => setOpenMobile((prev) => !prev)}
          className="w-full min-h-[44px] px-4 rounded-site-card border border-site-line bg-site-surface text-[13.5px] font-medium text-site-ink flex items-center justify-between"
        >
          <span>文档目录</span>
          <span className="tabular-mono text-xs text-site-muted">
            {openMobile ? "收起 ▲" : "展开 ▼"}
          </span>
        </button>
        {openMobile && (
          <div className="mt-3 p-4 rounded-site-card border border-site-line bg-site-bg">
            {renderSearchBox(mobileInputRef)}
            {navContent}
          </div>
        )}
      </div>

      {/* 桌面端粘性侧边栏 */}
      <aside className="hidden lg:block lg:col-span-3">
        <div className="sticky top-24 max-h-[calc(100vh-7rem)] overflow-y-auto pr-3">
          {renderSearchBox(desktopInputRef)}
          {navContent}
        </div>
      </aside>
    </>
  )
}
