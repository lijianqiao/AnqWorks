/**
 * 刊物级 Markdown 渲染组件（对齐 DESIGN.md v2.0.0）
 *
 * - 标题采用 400 字重衬线体（#141413），正文采用温润暖墨（#3d3d3a）；
 * - 链接使用单一陶土珊瑚红（#cc785c），行内代码为暖米色（#efe9de），代码块为暖炭黑（#181715）。
 */
import ReactMarkdown from "react-markdown"
import remarkGfm from "remark-gfm"

interface MarkdownViewProps {
  content: string
  className?: string
}

export function MarkdownView({ content, className }: MarkdownViewProps) {
  return (
    <div
      className={`space-y-4 text-[15px] leading-[1.75] text-[#3d3d3a] ${className ?? ""}`}
    >
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h1: ({ children }) => (
            <h1 className="font-serif text-3xl font-normal tracking-[-0.5px] text-[#141413] pt-2">
              {children}
            </h1>
          ),
          h2: ({ children }) => (
            <h2 className="font-serif text-2xl font-normal tracking-[-0.3px] text-[#141413] pt-3">
              {children}
            </h2>
          ),
          h3: ({ children }) => (
            <h3 className="text-lg font-medium text-[#141413] pt-2">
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
              className="editorial-link"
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
              <code className="tabular-mono text-[13px] px-1.5 py-0.5 rounded-[4px] bg-[#efe9de] text-[#141413]">
                {children}
              </code>
            )
          },
          pre: ({ children }) => (
            <pre className="rounded-[12px] bg-[#181715] text-[#faf9f5] p-5 overflow-x-auto border border-[#2e2c28]">
              {children}
            </pre>
          ),
          blockquote: ({ children }) => (
            <blockquote className="border-l-2 border-[#cc785c] pl-4 text-[#6c6a64]">
              {children}
            </blockquote>
          ),
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  )
}
