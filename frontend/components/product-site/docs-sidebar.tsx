"use client"

/**
 * 产品文档中心响应式左侧目录树组件（全量使用 --site-* 变量，深浅 10 套风格自适应）
 */

import { useState } from "react"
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

  const navContent = (
    <div className="space-y-6">
      {groups.map((group) => (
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
      ))}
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
            {navContent}
          </div>
        )}
      </div>

      {/* 桌面端粘性侧边栏 */}
      <aside className="hidden lg:block lg:col-span-3">
        <div className="sticky top-24 max-h-[calc(100vh-7rem)] overflow-y-auto pr-3">
          {navContent}
        </div>
      </aside>
    </>
  )
}
