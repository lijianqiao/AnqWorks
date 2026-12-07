/**
 * Lenis 平滑滚动 + GSAP ScrollTrigger 同步容器（仅用于前台公开页面）
 *
 * 实现流程：
 * 1. 检测用户是否开启 `prefers-reduced-motion: reduce`，若开启则跳过 Lenis，保持原生瞬间滚动；
 * 2. 创建 Lenis 实例并与 `gsap.ticker` / `ScrollTrigger.update` 绑定同一帧循环，确保 3D 滚动运镜零抖动；
 * 3. 组件卸载时完整销毁 Lenis 与 ticker 监听，避免路由切换残留监听。
 */
"use client"

import { useEffect } from "react"
import Lenis from "lenis"
import gsap from "gsap"
import { ScrollTrigger } from "gsap/ScrollTrigger"

gsap.registerPlugin(ScrollTrigger)

export function LenisProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    if (typeof window === "undefined") return
    const media = window.matchMedia("(prefers-reduced-motion: reduce)")
    if (media.matches) return

    const lenis = new Lenis({
      duration: 1.05,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    })

    lenis.on("scroll", ScrollTrigger.update)

    const raf = (time: number) => {
      lenis.raf(time * 1000)
    }
    gsap.ticker.add(raf)
    gsap.ticker.lagSmoothing(0)

    return () => {
      gsap.ticker.remove(raf)
      lenis.destroy()
    }
  }, [])

  return <>{children}</>
}
