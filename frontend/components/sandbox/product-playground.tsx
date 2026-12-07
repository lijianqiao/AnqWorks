/**
 * Supabase 风格悬浮软件真实 UI 双窗与 ZephBar（闪念）微缩沙盒（ProductPlayground）
 *
 * 严格对齐 frontend/DESIGN.md v2.0.0 与 lijianqiao/ZephBar 真实功能：
 * - 顶部无过冲弹簧 `layoutId`（SPRING_PRECISION）切换 5 个真实开源项目；
 * - 左侧 `product-ui-window`（`#ffffff`）：真实可敲的 ZephBar（`Alt + Space`）液态玻璃指令条模拟器，
 *   支持 `file`（全盘 300 万节点秒搜）、`ocr`（截图识图翻译）、`clip`（隐私剪贴板）、`n`（闪念速记）；
 * - 右侧错层伴随窗：Activity Inspector（Rust + Win32 ≤ 17 MB vs Electron）+ Release Integrity（当前选中作品直链）。
 */
"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import { motion, useReducedMotion } from "motion/react"
import type { Product } from "@/lib/types"
import { SPRING_PRECISION } from "@/lib/motion-tokens"

interface SandboxCommand {
  id: string
  cmd: string
  label: string
  meta: string
  category: "file" | "ocr" | "clip" | "note"
}

const SANDBOX_COMMANDS: SandboxCommand[] = [
  {
    id: "file-search",
    cmd: "file",
    label: "全盘 300 万节点文件秒搜",
    meta: "SIMD + mmap · 10–12 ms",
    category: "file",
  },
  {
    id: "ocr-translate",
    cmd: "ocr",
    label: "Ctrl + V 截图识图与在线翻译",
    meta: "/ocr · 离线词典 / LLM",
    category: "ocr",
  },
  {
    id: "clip-history",
    cmd: "clip",
    label: "隐私优先剪贴板回溯",
    meta: "自动跳过密码管理器",
    category: "clip",
  },
  {
    id: "quick-note",
    cmd: "n",
    label: "闪念速记（输入 n 即刻记一条）",
    meta: "本地落盘 · 不抢焦点",
    category: "note",
  },
]

export function ProductPlayground({ products }: { products: Product[] }) {
  const reducedMotion = useReducedMotion()
  const [selectedSlug, setSelectedSlug] = useState(products[0]?.slug ?? "")
  const [toolCount, setToolCount] = useState(3)

  // ZephBar 本地 0ms 模拟状态
  const [query, setQuery] = useState("")
  const [engineMode, setEngineMode] = useState<
    "ZephIndexSvc" | "Everything 桥接"
  >("ZephIndexSvc")
  const [, setNoteCount] = useState(12)
  const [feedback, setFeedback] = useState(
    "Alt + Space 就绪 · 输入 file / ocr / clip / n 或点击条目体验原生速度"
  )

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

  const rustMb = (17.0 * toolCount).toFixed(1)
  const electronMb = Math.round(215 * toolCount)
  const rustPercent = Math.max(8, Math.round((17 / 215) * 100))

  function runCommand(item: SandboxCommand) {
    if (item.category === "file") {
      setFeedback(
        `[${engineMode}] 检索 3,024,180 个文件命中 18 项 · 耗时 11.2 ms`
      )
      return
    }
    if (item.category === "ocr") {
      setFeedback(
        "/ocr 已识别剪贴板截图文字并翻译完成 · 顶部微胶囊反馈（不抢当前窗口焦点）"
      )
      return
    }
    if (item.category === "clip") {
      setFeedback(
        "已回溯最近 20 条文本/色块/路径记录（已自动过滤 1Password / Bitwarden）"
      )
      return
    }
    setNoteCount((prev) => {
      const next = prev + 1
      setFeedback(`闪念速记已写入本地笔记（共 ${next} 条）· 0.4 ms`)
      return next
    })
  }

  if (!activeProduct) return null

  const isReleaseLink = activeProduct.download_url.includes("/releases")

  return (
    <div className="space-y-7">
      {/* 顶部无过冲弹簧 5 作品切换条 */}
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
          查看 {activeProduct.name} 完整说明与版本日志 →
        </Link>
      </div>

      {/* Supabase 风格双列错层悬浮真实桌面窗口 */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-7 items-start">
        {/* 主窗口：ZephBar（闪念）Alt+Space 指令条模拟器 */}
        <div className="lg:col-span-7 product-ui-window overflow-hidden">
          <div className="px-4 py-3 bg-[#faf9f5] border-b border-[#e6dfd8] flex items-center justify-between gap-3">
            <div className="flex items-center gap-1.5" aria-hidden="true">
              <span className="h-2.5 w-2.5 rounded-full bg-[#cc785c]" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#dcd5cc]" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#dcd5cc]" />
            </div>
            <span className="tabular-mono text-xs text-[#6c6a64]">
              ZephBar（闪念）— Alt + Space
            </span>
            <span className="tabular-mono text-[11px] text-[#6c6a64]">
              ~2.5 MB EXE
            </span>
          </div>

          <div className="p-5 space-y-3.5">
            {/* 原生引擎状态条 */}
            <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 rounded-[8px] bg-[#faf9f5] border border-[#ebe6df] text-xs">
              <span className="tabular-mono caption-upper text-[#6c6a64]">
                WIN32 / DIRECT2D
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setEngineMode((prev) =>
                      prev === "ZephIndexSvc"
                        ? "Everything 桥接"
                        : "ZephIndexSvc"
                    )
                  }
                  className="press-btn inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[6px] border border-[#e6dfd8] bg-white hover:border-[#cc785c] tabular-mono text-xs text-[#141413]"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-[#24b47e]" />
                  <span>{engineMode}</span>
                </button>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[6px] border border-[#e6dfd8] bg-white tabular-mono text-xs text-[#141413]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#cc785c]" />
                  <span>0.0% Idle CPU</span>
                </span>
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
                placeholder="输入 file / ocr / clip / n..."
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

            {/* 指令列表 */}
            <div className="space-y-1">
              {filteredCommands.length === 0 ? (
                <div className="py-5 text-center text-xs text-[#6c6a64]">
                  无匹配指令，可尝试输入 file / ocr / clip / n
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

        {/* 右侧错层伴随双窗：Activity Inspector + 选中作品信息卡 */}
        <div className="lg:col-span-5 lg:mt-6 space-y-5">
          {/* 伴随窗 1：Rust + Win32 vs Electron 内存对比 */}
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
                      Rust + Win32 原生 (≤ 17 MB)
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
                    <span>常规 Electron 桌面端</span>
                    <span>{electronMb} MB</span>
                  </div>
                  <div className="h-[7px] w-full rounded-full bg-[#efe9de] overflow-hidden">
                    <div className="h-full w-full rounded-full bg-[#cfc6b9]" />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 伴随窗 2：当前选中真实项目概览与直链 */}
          <div className="product-ui-window overflow-hidden">
            <div className="px-4 py-3 bg-[#faf9f5] border-b border-[#e6dfd8] flex items-center justify-between gap-2">
              <span className="tabular-mono text-xs text-[#141413] truncate">
                {activeProduct.github_repo || activeProduct.name}
              </span>
              <span className="inline-flex items-center gap-1.5 tabular-mono text-[11px] text-[#24b47e] shrink-0">
                <span className="h-1.5 w-1.5 rounded-full bg-[#24b47e]" />
                MIT / OPEN
              </span>
            </div>

            <div className="p-5 space-y-3 text-xs">
              <p className="text-[13px] leading-[1.6] text-[#3d3d3a]">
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
                  <span>STACK / OS</span>
                  <span className="text-[#141413] text-right">
                    {activeProduct.platforms.join(" · ") || "Open Source"}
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
                    <span>
                      {isReleaseLink ? "GitHub Releases 下载" : "前往 GitHub 仓库"}
                    </span>
                    <span aria-hidden="true">↗</span>
                  </a>
                )}
                <Link
                  href={`/products/${activeProduct.slug}`}
                  className="press-btn h-10 px-4 rounded-[8px] border border-[#e6dfd8] bg-[#faf9f5] hover:bg-[#f5f0e8] text-[#141413] inline-flex items-center text-[13px] font-medium"
                >
                  查看详情
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
