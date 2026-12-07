/**
 * 3D 雕塑静态降级视图（移动端 < 1024px、开启减少动态效果或加载占位时展示）
 *
 * 与 R3F 雕塑严格同色系：暖米白陶瓷 (#efe9de) + 深炭黑金属环 (#181715) + 陶土珊瑚红核心 (#cc785c)
 * + 底部暖灰接触投影，无冗余说明文字。
 */
export function StaticSculptureFallback() {
  return (
    <div
      className="relative h-[340px] lg:h-[450px] w-full rounded-[16px] bg-[#f5f0e8] border border-[#e6dfd8] flex items-center justify-center overflow-hidden"
      aria-label="精密陶瓷与炭黑金属结构静态示意"
    >
      <svg
        viewBox="0 0 320 320"
        className="w-[78%] h-[78%] max-w-[300px]"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* 展台暖灰接触投影 */}
        <ellipse cx="160" cy="272" rx="88" ry="14" fill="#d6cdc0" fillOpacity="0.65" />
        {/* 深炭黑倾斜外轨环 */}
        <ellipse
          cx="160"
          cy="154"
          rx="116"
          ry="44"
          transform="rotate(-24 160 154)"
          stroke="#181715"
          strokeWidth="6"
        />
        {/* 下层暖米白哑光陶瓷基座 */}
        <ellipse cx="160" cy="208" rx="76" ry="26" fill="#dfd7ca" />
        <path
          d="M84 190V208C84 222.359 118.026 234 160 234C201.974 234 236 222.359 236 208V190H84Z"
          fill="#e5ddd0"
        />
        <ellipse cx="160" cy="190" rx="76" ry="26" fill="#efe9de" />
        {/* 唯一彩色核心：陶土珊瑚红球体 */}
        <circle cx="160" cy="154" r="34" fill="#cc785c" />
        <circle cx="150" cy="144" r="10" fill="#e29a82" fillOpacity="0.45" />
        {/* 深炭黑中环 */}
        <ellipse
          cx="160"
          cy="154"
          rx="86"
          ry="24"
          stroke="#181715"
          strokeWidth="8"
        />
        {/* 上层暖米白哑光陶瓷盖体 + 同心凹槽 */}
        <path
          d="M84 100V118C84 132.359 118.026 144 160 144C201.974 144 236 132.359 236 118V100H84Z"
          fill="#e5ddd0"
        />
        <ellipse
          cx="160"
          cy="100"
          rx="76"
          ry="26"
          fill="#efe9de"
          stroke="#e6dfd8"
        />
        <ellipse cx="160" cy="100" rx="46" ry="15" stroke="#d8cfc2" strokeWidth="1.5" />
        <ellipse cx="160" cy="100" rx="22" ry="7" stroke="#181715" strokeWidth="1.2" />
        {/* 轨道珊瑚红轨迹点 */}
        <circle cx="264" cy="110" r="8" fill="#cc785c" />
      </svg>
    </div>
  )
}
