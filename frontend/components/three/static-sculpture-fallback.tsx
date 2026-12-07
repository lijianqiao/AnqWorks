/**
 * 3D「Alt + Space 机械键帽与悬浮指令条」静态降级视图（移动端 < 1024px、减少动态效果或加载占位时展示）
 *
 * 与 R3F 装置严格同构同色：暖米白陶瓷底座 (#efe9de) + 深炭黑 Alt 键帽 (#181715) +
 * 陶土珊瑚红 Space 键帽 (#cc785c) + 上方悬浮液态指令条。
 */
export function StaticSculptureFallback() {
  return (
    <div
      className="relative h-[340px] lg:h-[450px] w-full rounded-[16px] bg-[#f5f0e8] border border-[#e6dfd8] flex items-center justify-center overflow-hidden"
      aria-label="Alt + Space 机械键帽与悬浮指令条静态示意"
    >
      <svg
        viewBox="0 0 360 300"
        className="w-[84%] h-[84%] max-w-[320px]"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* 展台暖灰接触投影 */}
        <ellipse
          cx="180"
          cy="244"
          rx="124"
          ry="18"
          fill="#d6cdc0"
          fillOpacity="0.65"
        />

        {/* 上方悬浮 ZephBar 炭黑指令条 */}
        <rect x="64" y="54" width="232" height="44" rx="22" fill="#181715" />
        <circle cx="92" cy="76" r="7" fill="#cc785c" />
        <rect x="112" y="70" width="88" height="6" rx="3" fill="#faf9f5" />
        <rect x="112" y="81" width="54" height="4" rx="2" fill="#8e8b82" />
        <rect x="242" y="67" width="38" height="18" rx="9" fill="#efe9de" />

        {/* 客制化暖米白陶瓷底座 */}
        <rect
          x="44"
          y="168"
          width="272"
          height="64"
          rx="18"
          fill="#dfd7ca"
        />
        <rect
          x="44"
          y="156"
          width="272"
          height="60"
          rx="18"
          fill="#efe9de"
          stroke="#d6cdc0"
        />
        {/* 炭黑金属定位板 */}
        <rect x="64" y="168" width="232" height="36" rx="10" fill="#181715" />

        {/* 左键：1.25u 炭黑 Alt 键帽 */}
        <rect x="74" y="136" width="76" height="52" rx="10" fill="#181715" />
        <rect
          x="81"
          y="140"
          width="62"
          height="38"
          rx="7"
          fill="#252320"
          stroke="#3a3733"
        />
        <path
          d="M95 164H105L115 152H126M116 164H126"
          stroke="#faf9f5"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* 右键：2.25u 陶土珊瑚红 Space 空格键帽 */}
        <rect x="160" y="136" width="126" height="52" rx="10" fill="#b7664b" />
        <rect x="168" y="140" width="110" height="38" rx="7" fill="#cc785c" />
        {/* 空格盲打定位凸起横条 */}
        <rect x="206" y="166" width="34" height="3.5" rx="1.75" fill="#faf9f5" />
      </svg>
    </div>
  )
}
