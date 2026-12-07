/**
 * 3D 雕塑静态降级视图（移动端 < 1024px、开启减少动态效果、WebGL 不可用或加载占位时展示）
 *
 * 与 R3F 雕塑严格同色系：暖米白陶瓷 (#efe9de) + 深炭黑金属环 (#181715) + 陶土珊瑚红核心 (#cc785c)。
 */
export function StaticSculptureFallback() {
  return (
    <div
      className="relative h-[340px] lg:h-[460px] w-full rounded-[16px] bg-[#f5f0e8] border border-[#e6dfd8] flex items-center justify-center overflow-hidden"
      aria-label="精密陶瓷与炭黑金属结构静态示意"
    >
      <svg
        viewBox="0 0 320 320"
        className="w-[78%] h-[78%] max-w-[300px]"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* 深炭黑倾斜外轨环 */}
        <ellipse
          cx="160"
          cy="160"
          rx="116"
          ry="44"
          transform="rotate(-24 160 160)"
          stroke="#181715"
          strokeWidth="6"
        />
        {/* 下层暖米白哑光陶瓷基座 */}
        <ellipse cx="160" cy="214" rx="76" ry="26" fill="#dfd7ca" />
        <path
          d="M84 196V214C84 228.359 118.026 240 160 240C201.974 240 236 228.359 236 214V196H84Z"
          fill="#e5ddd0"
        />
        <ellipse cx="160" cy="196" rx="76" ry="26" fill="#efe9de" />
        {/* 唯一彩色核心：陶土珊瑚红球体 */}
        <circle cx="160" cy="160" r="34" fill="#cc785c" />
        <circle cx="150" cy="150" r="10" fill="#e29a82" fillOpacity="0.45" />
        {/* 深炭黑中环 */}
        <ellipse
          cx="160"
          cy="160"
          rx="86"
          ry="24"
          stroke="#181715"
          strokeWidth="8"
        />
        {/* 上层暖米白哑光陶瓷盖体 */}
        <path
          d="M84 106V124C84 138.359 118.026 150 160 150C201.974 150 236 138.359 236 124V106H84Z"
          fill="#e5ddd0"
        />
        <ellipse
          cx="160"
          cy="106"
          rx="76"
          ry="26"
          fill="#efe9de"
          stroke="#e6dfd8"
        />
        {/* 轨道珊瑚红轨迹点 */}
        <circle cx="264" cy="116" r="8" fill="#cc785c" />
      </svg>

      <div className="absolute left-4 right-4 bottom-4 flex items-center justify-between">
        <span className="tabular-mono caption-upper text-[#6c6a64]">
          CERAMIC · CHARCOAL · CORAL
        </span>
        <span className="tabular-mono text-[11px] text-[#8e8b82]">
          STATIC VIEW
        </span>
      </div>
    </div>
  )
}
