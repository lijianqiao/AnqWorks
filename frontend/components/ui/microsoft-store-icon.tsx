/**
 * 微软商店（Microsoft Store）极简矢量图标
 *
 * 采用商店提袋轮廓 + 经典四格徽标，适配浅色/深色按钮（默认跟随 currentColor）。
 */
interface MicrosoftStoreIconProps {
  size?: number
  className?: string
}

export function MicrosoftStoreIcon({
  size = 15,
  className = "",
}: MicrosoftStoreIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      {/* 提袋手柄 */}
      <path
        d="M8.5 7V5.5A3.5 3.5 0 0 1 12 2a3.5 3.5 0 0 1 3.5 3.5V7"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      {/* 商店袋身 */}
      <rect
        x="3.5"
        y="7"
        width="17"
        height="14.5"
        rx="2.5"
        stroke="currentColor"
        strokeWidth="1.8"
      />
      {/* 四格徽标 */}
      <rect x="8.2" y="10.7" width="3.2" height="3.2" rx="0.4" fill="currentColor" />
      <rect x="12.6" y="10.7" width="3.2" height="3.2" rx="0.4" fill="currentColor" />
      <rect x="8.2" y="15.1" width="3.2" height="3.2" rx="0.4" fill="currentColor" />
      <rect x="12.6" y="15.1" width="3.2" height="3.2" rx="0.4" fill="currentColor" />
    </svg>
  )
}
