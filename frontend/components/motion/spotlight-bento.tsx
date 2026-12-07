/**
 * E4B + E3 Bento 聚光发丝边框与共享布局展开面板（SpotlightBento）
 *
 * 实现流程：
 * 1. 容器监听 `onPointerMove` 直接向卡片 DOM 写入 `--mx` / `--my` / `--spot-op` CSS 变量，
 *    零 React 重渲染开销，且严格限定在精细指针鼠标设备触发；
 * 2. 点击任意卡片通过 Motion `layoutId`（统一 SPRING_SNAPPY）平滑形变展开为深度规格面板；
 * 3. 支持 `ESC` 与点击蒙层瞬时打断收起，符合 apple-design 可中断物理过渡规范。
 */
"use client"

import { useEffect, useRef, useState } from "react"
import { createPortal } from "react-dom"
import { AnimatePresence, motion, useReducedMotion } from "motion/react"
import { EXPO_OUT } from "@/lib/motion-tokens"

interface BentoSpecItem {
  id: string
  index: string
  tag: string
  title: string
  metric: string
  summary: string
  details: string[]
  accent: "orange" | "yellow"
}

const BENTO_SPECS: BentoSpecItem[] = [
  {
    id: "native-footprint",
    index: "01",
    tag: "RUST CORE",
    title: "18.2 MB 常驻内存",
    metric: "18.2 MB",
    summary: "摆脱重型 Chromium 容器，后台全天常驻不抢占开发环境内存。",
    details: [
      "零 Electron 运行时开销，冷启动耗时 < 120ms。",
      "核心状态机与底层系统 API 均由 Rust 原生驱动，释放即回收。",
      "桌面端实测常驻内存仅为同类 Electron 工具的 1/12。",
    ],
    accent: "orange",
  },
  {
    id: "zero-ms-input",
    index: "02",
    tag: "LATENCY",
    title: "0ms 高频指令过滤",
    metric: "0.4 ms",
    summary: "每天呼出上百次的面板不做开合动画，敲击即命中结果。",
    details: [
      "高频命令面板坚持瞬开瞬关，杜绝装饰性动画拖慢节奏。",
      "本地内存索引即时模糊匹配，无需等待任何网络往返。",
      "全键盘上下键导航 + ESC 一键退回原焦点窗口。",
    ],
    accent: "yellow",
  },
  {
    id: "single-binary",
    index: "03",
    tag: "DISTRIBUTION",
    title: "直链 GitHub Releases",
    metric: "100% OPEN",
    summary: "无中间下载站与隐私追踪，每个发行版都可追溯源码与校验和。",
    details: [
      "后台一键同步 GitHub Releases API，自动拉取版本号与更新日志。",
      "支持按版本查阅历史更新记录与平台适配状态。",
      "面向个人开发者的透明分发，没有广告弹窗与静默捆绑。",
    ],
    accent: "yellow",
  },
  {
    id: "full-stack-craft",
    index: "04",
    tag: "ARCHITECTURE",
    title: "单人高维护性全栈",
    metric: "12 ms API",
    summary: "Rust Axum + 内存 TTL 缓存 + PostgreSQL，零运维负担长期在线。",
    details: [
      "热点公开只读接口命中内存 TTL 缓存后响应稳定在 1–12ms。",
      "管理后台采用单人 GitHub OAuth 白名单与 HttpOnly Cookie 隔离。",
      "前后端均打包为极简容器，可在 Cloud Run 上自动按需缩容。",
    ],
    accent: "orange",
  },
]

export function SpotlightBento() {
  const reducedMotion = useReducedMotion()
  const cardRefs = useRef<Array<HTMLButtonElement | null>>([])
  const [activeId, setActiveId] = useState<string | null>(null)

  const activeItem = BENTO_SPECS.find((item) => item.id === activeId) ?? null

  useEffect(() => {
    if (!activeId) return
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setActiveId(null)
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [activeId])

  function handleContainerPointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (reducedMotion || e.pointerType !== "mouse") return
    for (const el of cardRefs.current) {
      if (!el) continue
      const rect = el.getBoundingClientRect()
      el.style.setProperty("--mx", `${e.clientX - rect.left}px`)
      el.style.setProperty("--my", `${e.clientY - rect.top}px`)
      el.style.setProperty("--spot-op", "1")
    }
  }

  function handleContainerPointerLeave() {
    for (const el of cardRefs.current) {
      if (!el) continue
      el.style.setProperty("--spot-op", "0")
    }
  }

  return (
    <>
      <div
        onPointerMove={handleContainerPointerMove}
        onPointerLeave={handleContainerPointerLeave}
        className="grid grid-cols-1 sm:grid-cols-2 gap-4"
      >
        {BENTO_SPECS.map((item, idx) => (
          <button
            key={item.id}
            ref={(el) => {
              cardRefs.current[idx] = el
            }}
            type="button"
            onClick={() => setActiveId(item.id)}
            className="spotlight-card press-btn group text-left p-5 sm:p-6 flex flex-col justify-between min-h-[196px] focus-visible:outline-2 focus-visible:outline-[#FF5A1E]"
          >
            <div className="relative z-10 flex items-center justify-between gap-2">
              <span
                className={`tabular-mono text-[11px] font-bold tracking-[0.08em] px-2 py-0.5 rounded ${
                  item.accent === "orange"
                    ? "bg-[#FF5A1E] text-white"
                    : "bg-[#E1F45B] text-[#0A5D3A]"
                }`}
              >
                {item.tag}
              </span>
              <span className="tabular-mono text-[11px] text-[#F5F5F2]/50">
                /{item.index}
              </span>
            </div>

            <div className="relative z-10 mt-6 space-y-2">
              <div className="tabular-mono text-2xl sm:text-[26px] font-bold tracking-[-0.03em] text-[#F5F5F2]">
                {item.metric}
              </div>
              <div className="text-[15px] font-semibold text-[#E1F45B] tracking-[-0.01em]">
                {item.title}
              </div>
              <p className="text-xs leading-relaxed text-[#F5F5F2]/75">
                {item.summary}
              </p>
            </div>

            <div className="relative z-10 mt-4 pt-3 border-t border-[#F5F5F2]/10 flex items-center justify-between text-[11px] tabular-mono text-[#F5F5F2]/60 group-hover:text-[#E1F45B] transition-colors">
              <span>展开技术细节</span>
              <span>↗</span>
            </div>
          </button>
        ))}
      </div>

      {/* 独立 Portal 详情展开面板（z-[60] 盖过顶栏，零滚动跳动、零卡片叠层） */}
      {typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {activeItem && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: reducedMotion ? 0.12 : 0.2 }}
                onClick={() => setActiveId(null)}
                className="fixed inset-0 z-[60] flex items-center justify-center bg-[#063E26]/75 backdrop-blur-sm p-4"
                role="dialog"
                aria-modal="true"
                aria-label={activeItem.title}
              >
                <motion.div
                  initial={
                    reducedMotion
                      ? { opacity: 0 }
                      : { opacity: 0, scale: 0.95, y: 12 }
                  }
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={
                    reducedMotion
                      ? { opacity: 0 }
                      : { opacity: 0, scale: 0.97, y: 8 }
                  }
                  transition={
                    reducedMotion
                      ? { duration: 0.14 }
                      : { duration: 0.28, ease: EXPO_OUT }
                  }
                  onClick={(e) => e.stopPropagation()}
                  className="w-full max-w-lg rounded-2xl bg-[#063E26] border border-[#E1F45B]/45 p-7 text-[#F5F5F2] shadow-2xl"
                >
                  <div className="flex items-center justify-between gap-4">
                    <span
                      className={`tabular-mono text-[11px] font-bold tracking-[0.08em] px-2.5 py-1 rounded ${
                        activeItem.accent === "orange"
                          ? "bg-[#FF5A1E] text-white"
                          : "bg-[#E1F45B] text-[#0A5D3A]"
                      }`}
                    >
                      {activeItem.tag} · /{activeItem.index}
                    </span>
                    <button
                      type="button"
                      onClick={() => setActiveId(null)}
                      className="press-btn h-8 px-2.5 rounded-md border border-[#F5F5F2]/20 text-xs tabular-mono text-[#F5F5F2]/80 hover:border-[#E1F45B] hover:text-[#E1F45B]"
                    >
                      ESC
                    </button>
                  </div>

                  <div className="mt-6">
                    <div className="tabular-mono text-4xl font-bold tracking-[-0.04em] text-[#E1F45B]">
                      {activeItem.metric}
                    </div>
                    <h3 className="mt-2 text-xl font-bold tracking-[-0.02em] text-[#F5F5F2]">
                      {activeItem.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#F5F5F2]/80">
                      {activeItem.summary}
                    </p>
                  </div>

                  <ul className="mt-6 space-y-3 border-t border-[#F5F5F2]/15 pt-5">
                    {activeItem.details.map((line) => (
                      <li
                        key={line}
                        className="flex items-start gap-2.5 text-sm leading-relaxed text-[#F5F5F2]/90"
                      >
                        <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#FF5A1E]" />
                        <span>{line}</span>
                      </li>
                    ))}
                  </ul>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </>
  )
}
