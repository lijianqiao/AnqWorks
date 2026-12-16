"use client"

/**
 * 独立产品官网轻量滚动入场控制器（官网唯一的通用客户端动效壳，不引入 Motion / GSAP / Lenis）
 *
 * 原理：
 * - 监听子孙节点中所有带 `[data-reveal]` 的元素，露出 15% 时写入 `data-revealed`；
 * - 若系统开启 `prefers-reduced-motion: reduce` 或浏览器不支持 IntersectionObserver，立即全部显现。
 */

import { useEffect, useRef, type ReactNode } from "react"

export function SiteRevealScope({ children }: { children: ReactNode }) {
  const rootRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const root = rootRef.current
    if (!root) return

    const targets = Array.from(
      root.querySelectorAll<HTMLElement>("[data-reveal]")
    )
    if (targets.length === 0) return

    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches

    if (reduced || typeof IntersectionObserver === "undefined") {
      for (const el of targets) {
        el.setAttribute("data-revealed", "")
      }
      return
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.setAttribute("data-revealed", "")
            observer.unobserve(entry.target)
          }
        }
      },
      { threshold: 0.15, rootMargin: "0px 0px -24px 0px" }
    )

    for (const el of targets) {
      observer.observe(el)
    }

    return () => observer.disconnect()
  }, [])

  return <div ref={rootRef}>{children}</div>
}
