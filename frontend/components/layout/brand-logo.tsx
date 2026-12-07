/**
 * AnqWorks 品牌几何 Logo（严格对齐 DESIGN.md v2.0.0 三元色体系）
 *
 * 设计结构：
 * - 圆角方形底框 + 精密“A”字建筑拱门折线 + 居中陶土珊瑚红核心圆点（呼应首屏 3D 雕塑核心）；
 * - `variant="dark"` 用于浅色奶油画布（顶栏、登录页）；`variant="light"` 用于暖炭黑底色（页脚、后台侧栏）。
 */

interface BrandLogoProps {
  size?: number
  variant?: "dark" | "light"
  className?: string
}

export function BrandLogo({
  size = 28,
  variant = "dark",
  className,
}: BrandLogoProps) {
  const bg = variant === "dark" ? "#181715" : "#faf9f5"
  const stroke = variant === "dark" ? "#faf9f5" : "#181715"

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={`shrink-0 ${className ?? ""}`}
    >
      <rect width="32" height="32" rx="8" fill={bg} />
      <path
        d="M8.5 23.5L15.1 8.5H16.9L23.5 23.5"
        stroke={stroke}
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="16" cy="18.5" r="2.75" fill="#cc785c" />
    </svg>
  )
}
