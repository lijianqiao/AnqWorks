"use client"

/**
 * 独立产品官网首屏安装命令一键复制条（InstallCommandBar）
 *
 * - 适用于 winget / scoop / cargo / docker compose 等命令行安装场景；
 * - 全量使用 `--site-*` 变量，支持 `inverted` 模式以融入斜幅（slant）深蓝首屏；
 * - `command` 与 `hint` 均为空时返回 `null`，不占任何空间。
 */

import { useState } from "react"

interface InstallCommandBarProps {
  command: string
  hint?: string
  align?: "left" | "center"
  inverted?: boolean
}

export function InstallCommandBar({
  command,
  hint = "",
  align = "left",
  inverted = false,
}: InstallCommandBarProps) {
  const [copied, setCopied] = useState(false)
  const cleanCmd = command.trim()
  const cleanHint = hint.trim()

  if (!cleanCmd && !cleanHint) return null

  async function handleCopy() {
    if (!cleanCmd) return
    try {
      await navigator.clipboard.writeText(cleanCmd)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      // 剪贴板不可用时静默忽略
    }
  }

  return (
    <div
      className={`space-y-2 ${
        align === "center" ? "flex flex-col items-center" : ""
      }`}
    >
      {cleanCmd && (
        <div
          className={`inline-flex items-center gap-2.5 max-w-full rounded-site-button border px-3.5 py-2 tabular-mono text-[12.5px] ${
            inverted
              ? "border-white/20 bg-white/10 text-white"
              : "border-site-line bg-site-surface text-site-ink"
          }`}
        >
          <span
            aria-hidden="true"
            className={
              inverted
                ? "text-site-accent select-none shrink-0"
                : "text-site-muted select-none shrink-0"
            }
          >
            $
          </span>
          <code className="overflow-x-auto whitespace-nowrap max-w-[66vw] sm:max-w-[460px]">
            {cleanCmd}
          </code>
          <button
            type="button"
            onClick={handleCopy}
            aria-label="复制安装命令"
            className={`shrink-0 px-2 py-0.5 rounded-[5px] text-[11.5px] font-sans font-medium transition-colors cursor-pointer ${
              copied
                ? "bg-site-accent text-site-on-accent"
                : inverted
                  ? "bg-white/12 hover:bg-white/22 text-white/90"
                  : "bg-site-bg hover:bg-site-surface-2 text-site-muted hover:text-site-ink border border-site-line"
            }`}
          >
            {copied ? "已复制" : "复制"}
          </button>
        </div>
      )}

      {cleanHint && (
        <p
          className={`text-[12.5px] tabular-mono ${
            inverted ? "text-white/60" : "text-site-muted"
          }`}
        >
          {cleanHint}
        </p>
      )}
    </div>
  )
}
