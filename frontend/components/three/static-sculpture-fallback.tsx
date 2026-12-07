/**
 * 3D 雕塑静态降级视图（移动端 < 1024px、开启系统减少动态效果或无 WebGL 时启用）
 *
 * 使用轻量等轴测矢量硬件结构图保持 Light Precision Studio 视觉秩序，不消耗 GPU。
 */
export function StaticSculptureFallback({
  variant = "hero",
}: {
  variant?: "hero" | "choreo"
}) {
  const isDark = variant === "choreo"
  const stroke = isDark ? "rgba(245, 245, 242, 0.25)" : "rgba(10, 93, 58, 0.22)"
  const plateFill = isDark ? "#063E26" : "#0A5D3A"
  const plateHi = isDark ? "#0F7A4D" : "#0E6F46"

  return (
    <div
      className={`relative w-full aspect-square max-w-[380px] mx-auto flex items-center justify-center rounded-2xl border ${
        isDark
          ? "border-[#F5F5F2]/15 bg-[#063E26]/60"
          : "border-[#0A5D3A]/15 bg-white/60"
      }`}
      aria-label="精密 CNC 硬件拆解示意"
    >
      <svg
        viewBox="0 0 320 320"
        className="w-[82%] h-[82%]"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* 底部定位格 */}
        <path
          d="M160 44L270 108V212L160 276L50 212V108L160 44Z"
          stroke={stroke}
          strokeDasharray="4 4"
        />
        {/* 下层外壳 */}
        <g transform={isDark ? "translate(0 22)" : "translate(0 6)"}>
          <path d="M160 176L236 220L160 264L84 220L160 176Z" fill={plateFill} />
          <path
            d="M160 176L236 220V232L160 276L84 232V220L160 176Z"
            stroke="#E1F45B"
            strokeOpacity="0.45"
          />
        </g>
        {/* 中央橘红机械核心 */}
        <g>
          <path d="M160 116L212 146L160 176L108 146L160 116Z" fill="#FF5A1E" />
          <path d="M212 146V180L160 210V176L212 146Z" fill="#D9450E" />
          <path d="M108 146V180L160 210V176L108 146Z" fill="#FF7743" />
          <circle cx="160" cy="146" r="10" fill="#E1F45B" />
        </g>
        {/* 上层切削外壳 */}
        <g transform={isDark ? "translate(0 -24)" : "translate(0 -6)"}>
          <path d="M160 66L236 110L160 154L84 110L160 66Z" fill={plateHi} />
          <path d="M236 110V126L160 170V154L236 110Z" fill={plateFill} />
          <path d="M84 110V126L160 170V154L84 110Z" fill="#084E30" />
          <path
            d="M126 110L160 90L194 110"
            stroke="#E1F45B"
            strokeWidth="2.5"
          />
        </g>
      </svg>

      <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between tabular-mono text-[10px] tracking-[0.08em] opacity-75">
        <span className={isDark ? "text-[#E1F45B]" : "text-[#0A5D3A]"}>
          {isDark ? "EXPLODED CORE" : "CNC MODULE 01"}
        </span>
        <span className={isDark ? "text-[#F5F5F2]/70" : "text-[#5C7469]"}>
          STATIC VIEW
        </span>
      </div>
    </div>
  )
}
