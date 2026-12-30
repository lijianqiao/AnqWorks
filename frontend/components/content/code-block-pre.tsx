"use client"

/**
 * Markdown 代码块包装器（支持语言角标与一键复制，主站与产品文档共用）
 *
 * - 从子级 `<code>` 的 `language-*` 类名提取语言标识（无语言时保持干净无标签）；
 * - 通过 `preRef.current?.innerText` 读取纯代码文本复制，避免改动 Markdown SSR 节点导致 Hydration 异常。
 */

import { isValidElement, useRef, useState, type ReactNode } from "react"

interface CodeBlockPreProps {
  children?: ReactNode
}

function detectLanguage(children: ReactNode): string {
  if (!isValidElement<{ className?: string }>(children)) return ""
  const cls = children.props.className ?? ""
  const match = /language-([\w-]+)/.exec(cls)
  return match ? match[1] : ""
}

export function CodeBlockPre({ children }: CodeBlockPreProps) {
  const preRef = useRef<HTMLPreElement | null>(null)
  const [copied, setCopied] = useState(false)
  const language = detectLanguage(children)

  async function handleCopy() {
    const text = preRef.current?.innerText?.replace(/\n$/, "") ?? ""
    if (!text) return
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      // 剪贴板不可用时静默忽略
    }
  }

  return (
    <div className="relative group rounded-[12px] bg-[#181715] text-[#faf9f5] border border-[var(--site-line,#2e2c28)] overflow-hidden">
      <div className="flex items-center justify-between gap-2 px-4 py-2 border-b border-white/10 text-[11px] tabular-mono text-white/55">
        <span className="uppercase tracking-[0.06em]">
          {language || "code"}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          aria-label="复制代码"
          className={`px-2 py-0.5 rounded-[5px] font-sans text-[11.5px] transition-colors cursor-pointer ${
            copied
              ? "bg-[#24b47e]/20 text-[#6ee7b7]"
              : "bg-white/8 hover:bg-white/16 text-white/80 hover:text-white"
          }`}
        >
          {copied ? "已复制" : "复制"}
        </button>
      </div>
      <pre
        ref={preRef}
        className="p-4 sm:p-5 overflow-x-auto text-[13px] leading-relaxed"
      >
        {children}
      </pre>
    </div>
  )
}
