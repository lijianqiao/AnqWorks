/**
 * 刊物衬线大标题遮罩切割入场组件（Masked Text Reveal，对齐 DESIGN.md v2.0.0 §3.2）
 *
 * - 使用纯 CSS 首帧关键帧动画 `.anq-reveal-line`（Expo Out `[0.16, 1, 0.3, 1]`），0ms 开始不阻塞 LCP；
 * - 支持可选 `accentSuffix` 在末行末尾点缀单一陶土珊瑚红标点（如句号 `。`）。
 */

interface SplitRevealProps {
  lines: string[]
  className?: string
  lineClassName?: string
  delayStart?: number
  accentSuffix?: string
}

export function SplitReveal({
  lines,
  className,
  lineClassName,
  delayStart = 0,
  accentSuffix,
}: SplitRevealProps) {
  return (
    <span className={`block ${className ?? ""}`}>
      {lines.map((line, index) => {
        const isLast = index === lines.length - 1
        return (
          <span
            key={`${line}-${index}`}
            className="block overflow-hidden py-[0.05em] -my-[0.05em]"
          >
            <span
              className={`anq-reveal-line ${lineClassName ?? ""}`}
              style={{
                animationDelay: `${Math.round((delayStart + index * 0.075) * 1000)}ms`,
              }}
            >
              {line}
              {isLast && accentSuffix ? (
                <span className="text-[#cc785c]">{accentSuffix}</span>
              ) : null}
            </span>
          </span>
        )
      })}
    </span>
  )
}
