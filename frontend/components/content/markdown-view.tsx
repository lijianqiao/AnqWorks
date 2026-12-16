/**
 * 刊物级 Markdown 渲染组件（同时服务主站与多风格产品独立官网）
 *
 * - 通过 `var(--site-*, 主站默认值)` 自动适配独立官网的深浅 10 套风格；
 * - 在主站未挂载 `[data-site-theme]` 时完全回退主站暖奶油/陶土红配色，外观零变化；
 * - 预先按源码行号生成只读标题锚点映射（与 `extractMarkdownToc` 完全一致），
 *   渲染阶段无状态变更，100% 兼容 React 19 Strict Mode 无 Hydration 差异。
 */
import { isValidElement, type ReactNode } from "react"
import ReactMarkdown from "react-markdown"
import remarkGfm from "remark-gfm"
import { slugifyHeading } from "@/lib/product-site"

interface MarkdownViewProps {
  content: string
  className?: string
}

function extractNodeText(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") {
    return String(node)
  }
  if (Array.isArray(node)) {
    return node.map(extractNodeText).join("")
  }
  if (isValidElement<{ children?: ReactNode }>(node)) {
    return extractNodeText(node.props.children)
  }
  return ""
}

/** 预先按 1-based 行号构建 H2/H3 锚点映射（纯函数、只读，渲染期间不产生副作用） */
function buildHeadingIdByLine(markdown: string): Map<number, string> {
  const lines = markdown.split(/\r?\n/)
  const byLine = new Map<number, string>()
  const seen = new Map<string, number>()
  let inFence = false

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i]
    if (/^\s*(?:```|~~~)/.test(line)) {
      inFence = !inFence
      continue
    }
    if (inFence) continue

    const match = /^(#{2,3})\s+(.+?)\s*#*$/.exec(line)
    if (!match) continue

    const text = match[2]
      .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
      .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
      .replace(/[`*_~]/g, "")
      .trim()

    if (!text) continue

    const baseId = slugifyHeading(text)
    const count = seen.get(baseId) ?? 0
    seen.set(baseId, count + 1)
    byLine.set(i + 1, count === 0 ? baseId : `${baseId}-${count + 1}`)
  }

  return byLine
}

export function MarkdownView({ content, className }: MarkdownViewProps) {
  const headingIdByLine = buildHeadingIdByLine(content)

  function resolveHeadingId(
    node: { position?: { start?: { line?: number } } } | undefined,
    children: ReactNode
  ): string {
    const line = node?.position?.start?.line
    if (line !== undefined) {
      const mapped = headingIdByLine.get(line)
      if (mapped) return mapped
    }
    return slugifyHeading(extractNodeText(children))
  }

  return (
    <div
      className={`space-y-4 text-[15px] leading-[1.75] text-[var(--site-ink,#3d3d3a)] ${className ?? ""}`}
    >
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h1: ({ children }) => (
            <h1 className="font-[var(--site-font-heading,var(--font-serif))] text-3xl font-normal tracking-[-0.5px] text-[var(--site-ink,#141413)] pt-2">
              {children}
            </h1>
          ),
          h2: ({ node, children }) => (
            <h2
              id={resolveHeadingId(node, children)}
              className="font-[var(--site-font-heading,var(--font-serif))] text-2xl font-normal tracking-[-0.3px] text-[var(--site-ink,#141413)] pt-3 scroll-mt-24"
            >
              {children}
            </h2>
          ),
          h3: ({ node, children }) => (
            <h3
              id={resolveHeadingId(node, children)}
              className="text-lg font-medium text-[var(--site-ink,#141413)] pt-2 scroll-mt-24"
            >
              {children}
            </h3>
          ),
          p: ({ children }) => <p className="leading-[1.75]">{children}</p>,
          ul: ({ children }) => (
            <ul className="list-disc pl-5 space-y-1.5">{children}</ul>
          ),
          ol: ({ children }) => (
            <ol className="list-decimal pl-5 space-y-1.5">{children}</ol>
          ),
          a: ({ href, children }) => (
            <a
              href={href}
              target={href?.startsWith("http") ? "_blank" : undefined}
              rel={href?.startsWith("http") ? "noopener noreferrer" : undefined}
              className="text-[var(--site-ink,#cc785c)] underline underline-offset-4 decoration-[var(--site-accent,#cc785c)] hover:opacity-80 transition-opacity"
            >
              {children}
            </a>
          ),
          code: ({ className: codeClass, children }) => {
            const isBlock = Boolean(codeClass)
            if (isBlock) {
              return (
                <code className="tabular-mono text-[13px] leading-relaxed text-[#faf9f5]">
                  {children}
                </code>
              )
            }
            return (
              <code className="tabular-mono text-[13px] px-1.5 py-0.5 rounded-[4px] bg-[var(--site-surface-2,#efe9de)] text-[var(--site-ink,#141413)] border border-[var(--site-line,transparent)]">
                {children}
              </code>
            )
          },
          pre: ({ children }) => (
            <pre className="rounded-[12px] bg-[#181715] text-[#faf9f5] p-5 overflow-x-auto border border-[var(--site-line,#2e2c28)]">
              {children}
            </pre>
          ),
          blockquote: ({ children }) => (
            <blockquote className="border-l-2 border-[var(--site-accent,#cc785c)] pl-4 text-[var(--site-muted,#6c6a64)]">
              {children}
            </blockquote>
          ),
          table: ({ children }) => (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-sm border border-[var(--site-line,#e6dfd8)]">
                {children}
              </table>
            </div>
          ),
          th: ({ children }) => (
            <th className="text-left p-2.5 bg-[var(--site-surface,#f5f0e8)] border-b border-[var(--site-line,#e6dfd8)] text-[var(--site-ink,#141413)] font-medium">
              {children}
            </th>
          ),
          td: ({ children }) => (
            <td className="p-2.5 border-b border-[var(--site-line,#e6dfd8)]">
              {children}
            </td>
          ),
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  )
}
