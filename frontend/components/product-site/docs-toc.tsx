"use client"

/**
 * 产品文档右侧页内大纲（DocsToc，带滚动联动高亮 Scroll Spy）
 *
 * 实现流程：
 * 1. 通过 `IntersectionObserver` 监听正文内与 `items` 匹配的 `h2[id]`、`h3[id]` 标题元素；
 * 2. 结合 `scroll` 兜底计算（按距顶部 120px 阈值回溯最近章节），保证快速滚动或页面底部时高亮始终准确；
 * 3. 全量使用 `--site-*` 变量，适配 10 套深浅官网风格。
 */

import { useEffect, useState } from "react"
import type { TocHeading } from "@/lib/product-site"

interface DocsTocProps {
  items: TocHeading[]
}

export function DocsToc({ items }: DocsTocProps) {
  const [activeId, setActiveId] = useState<string>(items[0]?.id ?? "")

  useEffect(() => {
    if (items.length === 0) return

    const headings = items
      .map((item) => document.getElementById(item.id))
      .filter((el): el is HTMLElement => Boolean(el))
    if (headings.length === 0) return

    function updateActiveByScroll() {
      const threshold = 128
      let current = headings[0].id
      for (const el of headings) {
        if (el.getBoundingClientRect().top <= threshold) {
          current = el.id
        } else {
          break
        }
      }
      setActiveId(current)
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort(
            (a, b) =>
              a.boundingClientRect.top - b.boundingClientRect.top
          )
        if (visible.length > 0 && visible[0].target.id) {
          setActiveId(visible[0].target.id)
        } else {
          updateActiveByScroll()
        }
      },
      {
        rootMargin: "-88px 0px -65% 0px",
        threshold: [0, 1],
      }
    )

    for (const el of headings) {
      observer.observe(el)
    }
    window.addEventListener("scroll", updateActiveByScroll, { passive: true })
    updateActiveByScroll()

    return () => {
      observer.disconnect()
      window.removeEventListener("scroll", updateActiveByScroll)
    }
  }, [items])

  if (items.length === 0) return null

  return (
    <aside className="hidden lg:block lg:col-span-3">
      <div className="sticky top-24 max-h-[calc(100vh-7rem)] overflow-y-auto pl-4 border-l border-site-line space-y-3">
        <div className="tabular-mono text-[11px] uppercase tracking-[0.08em] text-site-muted">
          本页目录
        </div>
        <ul className="space-y-1.5 text-[13px]">
          {items.map((item) => {
            const active = item.id === activeId
            return (
              <li
                key={item.id}
                className={item.level === 3 ? "pl-3" : undefined}
              >
                <a
                  href={`#${item.id}`}
                  onClick={() => setActiveId(item.id)}
                  className={`block leading-snug py-0.5 transition-colors ${
                    active
                      ? "text-site-ink font-medium -ml-[17px] pl-[15px] border-l-2 border-site-accent"
                      : "text-site-muted hover:text-site-ink"
                  }`}
                >
                  {item.text}
                </a>
              </li>
            )
          })}
        </ul>
      </div>
    </aside>
  )
}
