/**
 * 刊物衬线大标题遮罩切割入场组件（Masked Text Reveal，对齐 DESIGN.md v2.0.0 §3.2）
 *
 * 实现流程：
 * 1. 直接使用纯 CSS 首帧关键帧动画 `.anq-reveal-line`（Expo Out `[0.16, 1, 0.3, 1]`），
 *    在浏览器首次绘制（First Paint）瞬间即开始升起，不等 JS 水合，杜绝首屏 `<h1>` 空白并优化 LCP；
 * 2. 总时长控制在 `0.85s` 左右（720ms + 2×75ms 错峰），开启 `prefers-reduced-motion` 自动静止呈现。
 */

interface SplitRevealProps {
  lines: string[]
  className?: string
  lineClassName?: string
  delayStart?: number
}

export function SplitReveal({
  lines,
  className,
  lineClassName,
  delayStart = 0,
}: SplitRevealProps) {
  return (
    <span className={`block ${className ?? ""}`}>
      {lines.map((line, index) => (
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
          </span>
        </span>
      ))}
    </span>
  )
}
