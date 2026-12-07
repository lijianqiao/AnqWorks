/**
 * E3 + E6 作品共享形变切换器与 ZephBar 实时交互微缩沙盒（ProductPlayground）
 *
 * 实现流程：
 * 1. 顶部使用 Motion `layoutId="active-product-pill"`（SPRING_SNAPPY）在真实后端作品列表间无缝切换；
 * 2. 左侧展示当前作品版本号、平台、简介、交互式 Rust (18.2 MB) vs Electron 内存对比滑块，
 *    以及直链 GitHub Releases 的橘红下载 CTA 与作品详情页链接；
 * 3. 右侧森林绿精密外壳内嵌真实可用的 ZephBar 微缩命令沙盒：
 *    - 实时输入 `audio` / `focus` / `clip` / `port` 0ms 本地过滤；
 *    - 点击或回车立即执行：切换音频设备、启动/暂停真实倒计时番茄钟、巡检本地端口或复制片段。
 */
"use client"

import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { motion, useReducedMotion } from "motion/react"
import type { Product } from "@/lib/types"
import { SPRING_SNAPPY } from "@/lib/motion-tokens"
import { MagneticButton } from "@/components/motion/magnetic-button"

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
    meta: "MacBook Pro ↔ AirPods Pro 2",
    category: "audio",
  },
  {
    id: "focus-toggle",
    cmd: "focus",
    label: "启动 / 暂停 25 分钟番茄专注钟",
    meta: "25:00 · 托盘红点提醒",
    category: "focus",
  },
  {
    id: "clip-search",
    cmd: "clip",
    label: "检索最近加密代码片段",
    meta: "SQLite FTS5 · 0.4ms",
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

const STATUS_BADGE: Record<
  Product["status"],
  { label: string; className: string }
> = {
  published: {
    label: "RELEASED",
    className: "bg-[#E1F45B] text-[#0A5D3A]",
  },
  beta: {
    label: "BETA",
    className: "bg-[#FF5A1E] text-white",
  },
  wip: {
    label: "WIP",
    className: "bg-[#EAEAE4] text-[#0A5D3A]",
  },
}

function formatClock(seconds: number): string {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`
}

export function ProductPlayground({ products }: { products: Product[] }) {
  const reducedMotion = useReducedMotion()
  const [selectedSlug, setSelectedSlug] = useState(products[0]?.slug ?? "")
  const [toolCount, setToolCount] = useState(4)

  // E6 沙盒本地实时状态（零网络请求）
  const [query, setQuery] = useState("")
  const [audioDevice, setAudioDevice] = useState<
    "MacBook Pro Speakers" | "AirPods Pro 2"
  >("AirPods Pro 2")
  const [focusRunning, setFocusRunning] = useState(true)
  const [focusSeconds, setFocusSeconds] = useState(24 * 60 + 42)
  const [statusFeed, setStatusFeed] = useState(
    "就绪 · 敲击 audio / focus / clip / port 或点击下方指令"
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

  // 内存对比数值（Rust 约 18.2 MB/工具 vs Electron 约 215 MB/工具）
  const rustMb = (18.2 * toolCount).toFixed(1)
  const electronMb = Math.round(215 * toolCount)
  const rustPercent = Math.max(
    6,
    Math.round(((18.2 * toolCount) / (215 * toolCount)) * 100)
  )

  function runCommand(item: SandboxCommand) {
    if (item.category === "audio") {
      setAudioDevice((prev) => {
        const next =
          prev === "AirPods Pro 2" ? "MacBook Pro Speakers" : "AirPods Pro 2"
        setStatusFeed(`音频输出已瞬切至 ${next} (0.3ms)`)
        return next
      })
      return
    }
    if (item.category === "focus") {
      setFocusRunning((prev) => {
        const next = !prev
        setStatusFeed(
          next ? "番茄钟运行中 · 托盘橘红焦点已亮起" : "番茄钟已暂停"
        )
        return next
      })
      return
    }
    if (item.category === "clip") {
      setStatusFeed(
        "命中 3 条剪贴板记录：axum::Router / cargo test / supabase_url (0.4ms)"
      )
      return
    }
    setStatusFeed(
      "本地监听健康：:3000 Next.js (1.1ms) · :8080 Rust Axum (0.4ms) · :5432 Pooler"
    )
  }

  if (!activeProduct) return null

  const badge = STATUS_BADGE[activeProduct.status]

  return (
    <div className="space-y-8">
      {/* E3 共享布局弹簧 Tab 切换条 */}
      <div
        role="tablist"
        aria-label="作品切换"
        className="inline-flex flex-wrap items-center gap-1.5 rounded-xl bg-[#EAEAE4] p-1.5"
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
              className={`relative px-4 py-2 rounded-lg text-sm font-semibold tracking-[-0.01em] transition-colors ${
                isSelected ? "text-[#0A5D3A]" : "text-[#5C7469] hover:text-[#0A5D3A]"
              }`}
            >
              {isSelected && (
                <motion.span
                  layoutId={reducedMotion ? undefined : "active-product-pill"}
                  transition={SPRING_SNAPPY}
                  className="absolute inset-0 rounded-lg bg-[#E1F45B] shadow-xs"
                />
              )}
              <span className="relative z-10 inline-flex items-center gap-2">
                <span>{product.name}</span>
                {product.latest_version && (
                  <span className="tabular-mono text-[11px] opacity-75">
                    {product.latest_version}
                  </span>
                )}
              </span>
            </button>
          )
        })}
      </div>

      {/* 12 列主区：左 5 列作品规格 + 内存对比滑块；右 7 列可交互微缩沙盒 */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
        <div className="lg:col-span-5 flex flex-col justify-between gap-7">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`tabular-mono text-[11px] font-bold tracking-[0.08em] px-2.5 py-0.5 rounded ${badge.className}`}
              >
                {badge.label}
              </span>
              {activeProduct.latest_version && (
                <span className="tabular-mono text-xs text-[#5C7469]">
                  {activeProduct.latest_version}
                </span>
              )}
              {activeProduct.platforms.map((pf) => (
                <span
                  key={pf}
                  className="tabular-mono text-[11px] px-2 py-0.5 rounded border border-[#0A5D3A]/15 text-[#234235]"
                >
                  {pf}
                </span>
              ))}
            </div>

            <h3 className="text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-[#0A5D3A]">
              {activeProduct.name}
            </h3>
            <p className="text-[15px] leading-[1.75] text-[#234235]">
              {activeProduct.summary}
            </p>
          </div>

          {/* 实时内存占用对比滑块 */}
          <div className="rounded-2xl border border-[#0A5D3A]/15 bg-white p-5 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-semibold text-[#0A5D3A]">
                后台常驻内存对比
              </span>
              <span className="tabular-mono text-xs font-bold text-[#FF5A1E]">
                同时开启 {toolCount} 款效率工具
              </span>
            </div>

            <input
              type="range"
              min={1}
              max={10}
              value={toolCount}
              onChange={(e) => setToolCount(Number(e.target.value))}
              aria-label="同时开启工具数量"
              className="anq-slider w-full"
            />

            <div className="space-y-2.5 text-xs">
              <div>
                <div className="flex justify-between tabular-mono mb-1">
                  <span className="font-bold text-[#0A5D3A]">
                    AnqWorks (Rust 原生)
                  </span>
                  <span className="font-bold text-[#0A5D3A]">{rustMb} MB</span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-[#EAEAE4] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#0A5D3A] transition-[width] duration-150"
                    style={{ width: `${rustPercent}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between tabular-mono mb-1 text-[#5C7469]">
                  <span>常规 Electron 套壳应用</span>
                  <span>{electronMb} MB</span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-[#EAEAE4] overflow-hidden">
                  <div className="h-full w-full rounded-full bg-[#0A5D3A]/25" />
                </div>
              </div>
            </div>
          </div>

          {/* 动作按钮：直链 GitHub Releases + 作品详情页 */}
          <div className="flex flex-wrap items-center gap-3">
            {activeProduct.download_url && (
              <MagneticButton
                href={activeProduct.download_url}
                target="_blank"
                rel="noopener noreferrer"
                className="h-11 px-5 rounded-xl bg-[#FF5A1E] hover:bg-[#E5480E] text-white inline-flex items-center gap-2 text-sm font-semibold"
              >
                <span>GitHub Releases 下载</span>
                <span aria-hidden="true">↗</span>
              </MagneticButton>
            )}

            <Link
              href={`/products/${activeProduct.slug}`}
              className="press-btn h-11 px-5 rounded-xl border border-[#0A5D3A]/20 bg-white hover:border-[#0A5D3A] text-[#0A5D3A] inline-flex items-center gap-1.5 text-sm font-medium"
            >
              <span>查看版本与详情</span>
              <span aria-hidden="true">→</span>
            </Link>
          </div>
        </div>

        {/* 右 7 列：E6 实时交互微缩沙盒（森林绿工业外壳） */}
        <div className="lg:col-span-7 rounded-2xl bg-[#0A5D3A] text-[#F5F5F2] p-5 sm:p-7 flex flex-col justify-between gap-5 shadow-xl border border-[#063E26]">
          {/* 模拟系统顶栏：实时音频 + 番茄倒计时 */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#063E26] px-4 py-3 border border-[#F5F5F2]/10">
            <div className="flex items-center gap-2.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#FF5A1E]" />
              <span className="tabular-mono text-xs font-bold tracking-[0.06em] text-[#E1F45B]">
                ZEPHBAR LIVE SANDBOX
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-3 text-xs tabular-mono">
              <button
                type="button"
                onClick={() => runCommand(SANDBOX_COMMANDS[0])}
                className="press-btn px-2.5 py-1 rounded-md bg-[#0A5D3A] hover:bg-[#0E6F46] text-[#F5F5F2] border border-[#F5F5F2]/15"
              >
                🔊 {audioDevice}
              </button>
              <button
                type="button"
                onClick={() => runCommand(SANDBOX_COMMANDS[1])}
                className="press-btn inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#0A5D3A] hover:bg-[#0E6F46] border border-[#F5F5F2]/15"
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    focusRunning ? "bg-[#FF5A1E] animate-pulse" : "bg-[#5C7469]"
                  }`}
                />
                <span className="text-[#E1F45B] font-bold">
                  {formatClock(focusSeconds)}
                </span>
              </button>
            </div>
          </div>

          {/* 0ms 真实输入过滤栏 */}
          <div className="rounded-xl bg-white text-[#0A5D3A] overflow-hidden shadow-md">
            <div className="flex items-center gap-2.5 px-4 py-3 border-b border-[#0A5D3A]/12">
              <span className="tabular-mono text-xs font-bold text-[#FF5A1E]">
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
                placeholder="试试输入 audio / focus / clip / port..."
                aria-label="ZephBar 沙盒命令输入框"
                className="w-full bg-transparent text-sm text-[#0A5D3A] placeholder:text-[#5C7469] focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  className="shrink-0 whitespace-nowrap tabular-mono text-[11px] text-[#5C7469] hover:text-[#0A5D3A]"
                >
                  清除
                </button>
              )}
            </div>

            <div className="p-2 space-y-1">
              {filteredCommands.length === 0 ? (
                <div className="py-6 text-center text-xs text-[#5C7469]">
                  未找到指令，可尝试输入 audio / focus / clip / port
                </div>
              ) : (
                filteredCommands.map((item, idx) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => runCommand(item)}
                    className={`press-btn w-full flex items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-left transition-colors ${
                      idx === 0
                        ? "bg-[#E1F45B] text-[#0A5D3A]"
                        : "hover:bg-[#F5F5F2] text-[#234235]"
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="tabular-mono text-[11px] font-bold uppercase px-1.5 py-0.5 rounded bg-[#0A5D3A] text-[#F5F5F2] shrink-0">
                        {item.cmd}
                      </span>
                      <span className="text-sm font-medium truncate">
                        {item.label}
                      </span>
                    </div>
                    <span className="tabular-mono text-[11px] opacity-75 hidden sm:inline shrink-0">
                      {item.meta}
                    </span>
                  </button>
                ))
              )}
            </div>
          </div>

          {/* 实时执行回显条 */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#063E26] px-4 py-2.5 text-xs tabular-mono border border-[#F5F5F2]/10">
            <span className="text-[#E1F45B] truncate">{statusFeed}</span>
            <span className="text-[#F5F5F2]/60 shrink-0">
              18.2 MB RSS · 0.4ms
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}
