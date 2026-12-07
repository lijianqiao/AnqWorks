/**
 * Supabase 风格悬浮软件真实 UI 双窗与交互微缩沙盒（ProductPlayground，对齐 DESIGN.md v2.0.0 §2）
 *
 * 布局与视觉规范：
 * - 承载于 `#f5f0e8` 柔和过渡带之上，仅在 `product-ui-window` 内部使用纯白 `#ffffff`；
 * - 顶部提供无过冲弹簧 `layoutId`（SPRING_PRECISION）产品切换条，消费 Supabase 真实作品数据；
 * - 左侧主窗：真实可敲的 ZephBar 桌面命令面板（`audio`/`focus`/`clip`/`port` 0ms 过滤、实时音频与番茄钟）；
 * - 右侧错层堆叠两张伴随窗：Activity Inspector（Rust 14 MB vs Electron 内存滑块）与 Release Integrity（当前选中作品直链与版本校验）。
 */
"use client"

import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { motion, useReducedMotion } from "motion/react"
import type { Product } from "@/lib/types"
import { SPRING_PRECISION } from "@/lib/motion-tokens"

interface SandboxCommand {
  id: string
  cmd: string
  label: string
  meta: string
  category: "audio" | "focus" | "clip" | "port"
}

const SANDBOX_COMMANDS: SandboxCommand[] = [
  {
    id: "audio-switch",
    cmd: "audio",
    label: "切换系统音频输出源",
    meta: "MacBook ↔ AirPods Pro 2",
    category: "audio",
  },
  {
    id: "focus-toggle",
    cmd: "focus",
    label: "启动 / 暂停 25 分钟番茄专注钟",
    meta: "25:00 · 托盘计时",
    category: "focus",
  },
  {
    id: "clip-search",
    cmd: "clip",
    label: "检索本地加密剪贴板片段",
    meta: "SQLite FTS5 · 0.3 ms",
    category: "clip",
  },
  {
    id: "port-scan",
    cmd: "port",
    label: "巡检本地开发监听端口",
    meta: ":3000 / :8080 / :5432",
    category: "port",
  },
]

function formatClock(seconds: number): string {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`
}

export function ProductPlayground({ products }: { products: Product[] }) {
  const reducedMotion = useReducedMotion()
  const [selectedSlug, setSelectedSlug] = useState(products[0]?.slug ?? "")
  const [toolCount, setToolCount] = useState(4)

  // ZephBar 本地零延迟实时状态
  const [query, setQuery] = useState("")
  const [audioDevice, setAudioDevice] = useState<
    "MacBook Pro Speakers" | "AirPods Pro 2"
  >("AirPods Pro 2")
  const [focusRunning, setFocusRunning] = useState(true)
  const [focusSeconds, setFocusSeconds] = useState(24 * 60 + 42)
  const [feedback, setFeedback] = useState(
    "就绪 · 敲击关键词或点击条目即可在本地内存中即时执行"
  )

  useEffect(() => {
    if (!focusRunning) return
    const timer = window.setInterval(() => {
      setFocusSeconds((prev) => (prev > 0 ? prev - 1 : 25 * 60))
    }, 1000)
    return () => window.clearInterval(timer)
  }, [focusRunning])

  const activeProduct =
    products.find((p) => p.slug === selectedSlug) ?? products[0]

  const filteredCommands = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return SANDBOX_COMMANDS
    return SANDBOX_COMMANDS.filter(
      (item) =>
        item.cmd.includes(q) ||
        item.label.toLowerCase().includes(q) ||
        item.meta.toLowerCase().includes(q)
    )
  }, [query])

  const rustMb = (14.0 * toolCount).toFixed(1)
  const electronMb = Math.round(215 * toolCount)
  const rustPercent = Math.max(7, Math.round((14 / 215) * 100))

  function runCommand(item: SandboxCommand) {
    if (item.category === "audio") {
      setAudioDevice((prev) => {
        const next =
          prev === "AirPods Pro 2" ? "MacBook Pro Speakers" : "AirPods Pro 2"
        setFeedback(`音频输出已切换至 ${next} (0.3 ms)`)
        return next
      })
      return
    }
    if (item.category === "focus") {
      setFocusRunning((prev) => {
        const next = !prev
        setFeedback(next ? "番茄专注钟运行中" : "番茄专注钟已暂停")
        return next
      })
      return
    }
    if (item.category === "clip") {
      setFeedback(
        "命中 3 条本地加密片段：axum::Router / cargo test / supabase_url (0.3 ms)"
      )
      return
    }
    setFeedback(
      "本地端口健康：:3000 Next.js (1.1 ms) · :8080 Rust Axum (0.4 ms) · :5432 Pooler"
    )
  }

  if (!activeProduct) return null

  return (
    <div className="space-y-7">
      {/* 顶部无过冲弹簧作品切换条 */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div
          role="tablist"
          aria-label="作品切换"
          className="inline-flex flex-wrap items-center gap-1 rounded-[10px] bg-[#efe9de] p-1 border border-[#e6dfd8]"
        >
          {products.map((product) => {
            const isSelected = product.slug === activeProduct.slug
            return (
              <button
                key={product.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setSelectedSlug(product.slug)}
                className={`relative px-3.5 py-2 rounded-[8px] text-[13px] font-medium transition-colors ${
                  isSelected
                    ? "text-[#141413]"
                    : "text-[#6c6a64] hover:text-[#141413]"
                }`}
              >
                {isSelected && (
                  <motion.span
                    layoutId={reducedMotion ? undefined : "active-window-tab"}
                    transition={SPRING_PRECISION}
                    className="absolute inset-0 rounded-[8px] bg-[#faf9f5] border border-[#e6dfd8]"
                  />
                )}
                <span className="relative z-10 inline-flex items-center gap-2">
                  <span>{product.name}</span>
                  {product.latest_version && (
                    <span className="tabular-mono text-[11px] text-[#6c6a64]">
                      {product.latest_version}
                    </span>
                  )}
                </span>
              </button>
            )
          })}
        </div>

        <Link
          href={`/products/${activeProduct.slug}`}
          className="editorial-link text-sm font-medium"
        >
          查看 {activeProduct.name} 完整说明与更新日志 →
        </Link>
      </div>

      {/* Supabase 风格双列错层悬浮真实桌面窗口 */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-7 items-start">
        {/* 主窗口：ZephBar Live Interactive Desktop Window (#ffffff) */}
        <div className="lg:col-span-7 product-ui-window overflow-hidden">
          <div className="px-4 py-3 bg-[#faf9f5] border-b border-[#e6dfd8] flex items-center justify-between gap-3">
            <div className="flex items-center gap-1.5" aria-hidden="true">
              <span className="h-2.5 w-2.5 rounded-full bg-[#cc785c]" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#dcd5cc]" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#dcd5cc]" />
            </div>
            <span className="tabular-mono text-xs text-[#6c6a64]">
              ZephBar — Command Surface
            </span>
            <span className="tabular-mono text-[11px] text-[#6c6a64]">
              &lt; 1 ms
            </span>
          </div>

          <div className="p-5 space-y-3.5">
            {/* 系统托盘实时状态条 */}
            <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 rounded-[8px] bg-[#faf9f5] border border-[#ebe6df] text-xs">
              <span className="tabular-mono caption-upper text-[#6c6a64]">
                TRAY STATUS
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => runCommand(SANDBOX_COMMANDS[0])}
                  className="press-btn inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[6px] border border-[#e6dfd8] bg-white hover:border-[#cc785c] tabular-mono text-xs text-[#141413]"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-[#24b47e]" />
                  <span>{audioDevice}</span>
                </button>
                <button
                  type="button"
                  onClick={() => runCommand(SANDBOX_COMMANDS[1])}
                  className="press-btn inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[6px] border border-[#e6dfd8] bg-white hover:border-[#cc785c] tabular-mono text-xs text-[#141413]"
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      focusRunning ? "bg-[#cc785c]" : "bg-[#8e8b82]"
                    }`}
                  />
                  <span>{formatClock(focusSeconds)}</span>
                </button>
              </div>
            </div>

            {/* 0ms 真实输入过滤栏 */}
            <div className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-[8px] border border-[#e6dfd8] bg-[#faf9f5] focus-within:border-[#cc785c] focus-within:bg-white transition-colors">
              <span className="tabular-mono text-xs font-medium text-[#cc785c]">
                &gt;_
              </span>
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && filteredCommands[0]) {
                    e.preventDefault()
                    runCommand(filteredCommands[0])
                  }
                }}
                placeholder="输入 audio / focus / clip / port..."
                aria-label="ZephBar 沙盒命令输入框"
                className="w-full bg-transparent text-sm text-[#141413] placeholder:text-[#8e8b82] focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  className="shrink-0 whitespace-nowrap tabular-mono text-[11px] text-[#6c6a64] hover:text-[#141413]"
                >
                  清除
                </button>
              )}
            </div>

            {/* 指令列表（选中态 #e8e0d2） */}
            <div className="space-y-1">
              {filteredCommands.length === 0 ? (
                <div className="py-5 text-center text-xs text-[#6c6a64]">
                  无匹配指令，可尝试输入 audio / focus / clip / port
                </div>
              ) : (
                filteredCommands.map((item, idx) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => runCommand(item)}
                    className={`press-btn w-full flex items-center justify-between gap-3 rounded-[8px] px-3 py-2.5 text-left ${
                      idx === 0
                        ? "bg-[#e8e0d2] text-[#141413]"
                        : "hover:bg-[#faf9f5] text-[#252523]"
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="tabular-mono text-[11px] uppercase px-1.5 py-0.5 rounded-[4px] bg-[#181715] text-[#faf9f5] shrink-0">
                        {item.cmd}
                      </span>
                      <span className="text-sm font-medium truncate">
                        {item.label}
                      </span>
                    </div>
                    <span className="tabular-mono text-[11px] text-[#6c6a64] hidden sm:inline shrink-0">
                      {item.meta}
                    </span>
                  </button>
                ))
              )}
            </div>

            {/* 执行反馈条 */}
            <div className="px-3 py-2.5 rounded-[8px] bg-[#f5f0e8] tabular-mono text-xs text-[#252523]">
              {feedback}
            </div>
          </div>
        </div>

        {/* 右侧错层伴随双窗：Activity Inspector + Release Integrity */}
        <div className="lg:col-span-5 lg:mt-6 space-y-5">
          {/* 伴随窗 1：Rust vs Electron 内存对比 */}
          <div className="product-ui-window overflow-hidden">
            <div className="px-4 py-3 bg-[#faf9f5] border-b border-[#e6dfd8] flex items-center justify-between gap-2">
              <span className="tabular-mono text-xs text-[#141413]">
                Activity Inspector
              </span>
              <span className="tabular-mono text-xs text-[#cc785c]">
                同时开启 {toolCount} 款工具
              </span>
            </div>

            <div className="p-5 space-y-4">
              <input
                type="range"
                min={1}
                max={10}
                value={toolCount}
                onChange={(e) => setToolCount(Number(e.target.value))}
                aria-label="同时开启工具数量"
                className="warm-range w-full"
              />

              <div className="space-y-3 tabular-mono text-xs">
                <div>
                  <div className="flex justify-between mb-1.5">
                    <span className="text-[#141413]">
                      AnqWorks (Rust Native)
                    </span>
                    <span className="text-[#cc785c] font-medium">
                      {rustMb} MB
                    </span>
                  </div>
                  <div className="h-[7px] w-full rounded-full bg-[#efe9de] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#cc785c] transition-[width] duration-150"
                      style={{ width: `${rustPercent}%` }}
                    />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between mb-1.5 text-[#6c6a64]">
                    <span>Electron Desktop Apps</span>
                    <span>{electronMb} MB</span>
                  </div>
                  <div className="h-[7px] w-full rounded-full bg-[#efe9de] overflow-hidden">
                    <div className="h-full w-full rounded-full bg-[#cfc6b9]" />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 伴随窗 2：当前选中产品的发行版完整性卡片 */}
          <div className="product-ui-window overflow-hidden">
            <div className="px-4 py-3 bg-[#faf9f5] border-b border-[#e6dfd8] flex items-center justify-between gap-2">
              <span className="tabular-mono text-xs text-[#141413]">
                Release Integrity · {activeProduct.name}
              </span>
              <span className="inline-flex items-center gap-1.5 tabular-mono text-[11px] text-[#24b47e]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#24b47e]" />
                VERIFIED
              </span>
            </div>

            <div className="p-5 space-y-3 text-xs">
              <p className="text-[13px] leading-[1.55] text-[#3d3d3a]">
                {activeProduct.summary}
              </p>

              <div className="pt-3 border-t border-[#ebe6df] space-y-2 tabular-mono text-[#6c6a64]">
                <div className="flex justify-between gap-2">
                  <span>VERSION</span>
                  <span className="text-[#141413]">
                    {activeProduct.latest_version || activeProduct.status}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span>PLATFORMS</span>
                  <span className="text-[#141413] text-right">
                    {activeProduct.platforms.join(" / ") || "Cross-platform"}
                  </span>
                </div>
              </div>

              <div className="pt-2 flex flex-wrap items-center gap-2.5">
                {activeProduct.download_url && (
                  <a
                    href={activeProduct.download_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="press-btn h-10 px-4 rounded-[8px] bg-[#cc785c] hover:bg-[#a9583e] text-white inline-flex items-center gap-1.5 text-[13px] font-medium"
                  >
                    <span>GitHub Releases 下载</span>
                    <span aria-hidden="true">↗</span>
                  </a>
                )}
                <Link
                  href={`/products/${activeProduct.slug}`}
                  className="press-btn h-10 px-4 rounded-[8px] border border-[#e6dfd8] bg-[#faf9f5] hover:bg-[#f5f0e8] text-[#141413] inline-flex items-center text-[13px] font-medium"
                >
                  更新日志
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
