/**
 * 安全 Markdown 渲染组件（基于 react-markdown + remark-gfm，杜绝 XSS）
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
      className={`space-y-4 text-[15px] leading-[1.85] text-[#234235] ${className ?? ""}`}
    >
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h1: ({ children }) => (
            <h1 className="text-2xl font-bold tracking-[-0.025em] text-[#0A5D3A] pt-2">
              {children}
            </h1>
          ),
          h2: ({ children }) => (
            <h2 className="text-xl font-bold tracking-[-0.02em] text-[#0A5D3A] pt-3">
              {children}
            </h2>
          ),
          h3: ({ children }) => (
            <h3 className="text-lg font-semibold text-[#0A5D3A] pt-2">
              {children}
            </h3>
          ),
          p: ({ children }) => <p className="leading-[1.85]">{children}</p>,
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
              className="text-[#0A5D3A] underline decoration-[#FF5A1E] underline-offset-4 hover:text-[#FF5A1E]"
            >
              {children}
            </a>
          ),
          code: ({ className: codeClass, children }) => {
            const isBlock = Boolean(codeClass)
            if (isBlock) {
              return (
                <code className="tabular-mono text-xs leading-relaxed text-[#E1F45B]">
                  {children}
                </code>
              )
            }
            return (
              <code className="tabular-mono text-[13px] px-1.5 py-0.5 rounded bg-[#EAEAE4] text-[#0A5D3A]">
                {children}
              </code>
            )
          },
          pre: ({ children }) => (
            <pre className="rounded-xl bg-[#063E26] text-[#F5F5F2] p-5 overflow-x-auto border border-[#0A5D3A]/20">
              {children}
            </pre>
          ),
          blockquote: ({ children }) => (
            <blockquote className="border-l-2 border-[#FF5A1E] pl-4 text-[#5C7469]">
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
