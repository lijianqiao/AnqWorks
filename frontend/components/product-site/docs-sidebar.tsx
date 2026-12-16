"use client"

/**
 * 产品文档中心响应式左侧目录树组件
 *
 * - 桌面端粘性固定在左侧，按单层分组分类渲染，高亮当前阅读篇目；
 * - 移动端折叠为顶部目录抽屉按钮，避免遮挡正文阅读区。
 */

import { useState } from "react"
import Link from "next/link"
import type { DocCategoryGroup } from "@/lib/product-site"
import { getSiteLink } from "@/lib/product-site"

interface DocsSidebarProps {
  groups: DocCategoryGroup[]
  currentDocSlug: string
  basePath: string
}

export function DocsSidebar({
  groups,
  currentDocSlug,
  basePath,
}: DocsSidebarProps) {
  const [openMobile, setOpenMobile] = useState(false)

  const navContent = (
    <div className="space-y-6">
      {groups.map((group) => (
        <div key={group.category} className="space-y-2">
          <div className="tabular-mono text-[11px] uppercase tracking-[0.08em] text-[#6c6a64] px-2.5">
            {group.category}
          </div>
          <ul className="space-y-0.5">
            {group.docs.map((doc) => {
              const active = doc.slug === currentDocSlug
              return (
                <li key={doc.id}>
                  <Link
                    href={getSiteLink(basePath, `/docs/${doc.slug}`)}
                    onClick={() => setOpenMobile(false)}
                    className={`block px-2.5 py-1.5 rounded-[7px] text-[13.5px] leading-snug transition-colors ${
                      active
                        ? "bg-[#efe9de] text-[#141413] font-medium"
                        : "text-[#6c6a64] hover:text-[#141413] hover:bg-[#f5f0e8]"
                    }`}
                    style={
                      active
                        ? {
                            borderLeft: "2px solid var(--product-accent)",
                            borderTopLeftRadius: 2,
                            borderBottomLeftRadius: 2,
                          }
                        : undefined
                    }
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
          className="w-full h-10 px-4 rounded-[10px] border border-[#e6dfd8] bg-[#f5f0e8] text-[13.5px] font-medium text-[#141413] flex items-center justify-between"
        >
          <span>文档目录</span>
          <span className="tabular-mono text-xs text-[#6c6a64]">
            {openMobile ? "收起 ▲" : "展开 ▼"}
          </span>
        </button>
        {openMobile && (
          <div className="mt-3 p-4 rounded-[12px] border border-[#e6dfd8] bg-white">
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
