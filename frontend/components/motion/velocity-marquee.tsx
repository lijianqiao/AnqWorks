/**
 * E5 速率感应无尽跑马灯（VelocityMarquee）
 *
 * 实现流程：
 * 1. 全宽亮黄 `#E1F45B` 底色配深森林绿 `#0A5D3A` 字体，作为 Hero 与 3D 拆解区之间的高能视觉分割带；
 * 2. 使用 Motion `useScroll` + `useVelocity` + `useSpring` 实时捕获滚轮速度；
 * 3. 在 `useAnimationFrame` 中将基础巡航速度与滚轮速度叠加驱动 `translate3d`（纯 GPU 合成层）：
 *    静止时慢速巡航，向下滚轮时加速，快速向上回滚时短暂反向流动，悬停降速；
 * 4. 开启 `prefers-reduced-motion: reduce` 时静止展示，零眩晕风险。
 */
"use client"

import { useRef } from "react"
import {
  motion,
  useAnimationFrame,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  useVelocity,
} from "motion/react"

const KEYWORDS = [
  "RUST / AXUM",
  "18.2 MB RSS",
  "0MS COMMAND PALETTE",
  "LIGHT PRECISION STUDIO",
  "GITHUB RELEASES",
  "NATIVE DESKTOP TOOLS",
  "POSTGRESQL + SUPABASE",
]

export function VelocityMarquee() {
  const reducedMotion = useReducedMotion()
  const baseX = useMotionValue(0)
  const hoveringRef = useRef(false)
  const directionRef = useRef(1)

  const { scrollY } = useScroll()
  const scrollVelocity = useVelocity(scrollY)
  const smoothVelocity = useSpring(scrollVelocity, {
    damping: 45,
    stiffness: 380,
  })
  const velocityFactor = useTransform(smoothVelocity, [-2400, 0, 2400], [-4, 0, 4], {
    clamp: true,
  })

  // 将百分比包裹在 [-50%, 0%) 区间内实现无缝双轨道循环
  const x = useTransform(baseX, (v) => {
    const wrapped = ((((v % 50) + 50) % 50) - 50)
    return `${wrapped}%`
  })

  useAnimationFrame((_, delta) => {
    if (reducedMotion) return
    const vel = velocityFactor.get()
    if (vel < -0.35) {
      directionRef.current = -1
    } else if (vel > 0.35) {
      directionRef.current = 1
    }

    const baseSpeed = hoveringRef.current ? 1.0 : 3.2
    const speedBoost = Math.abs(vel) * 2.8
    const moveBy =
      directionRef.current * (baseSpeed + speedBoost) * (delta / 1000)

    baseX.set(baseX.get() - moveBy)
  })

  return (
    <div
      className="relative z-30 w-full overflow-hidden bg-[#E1F45B] text-[#0A5D3A] border-y border-[#0A5D3A]/20 select-none"
      onPointerEnter={() => {
        hoveringRef.current = true
      }}
      onPointerLeave={() => {
        hoveringRef.current = false
      }}
      aria-label="技术特征速率滚动条"
    >
      <motion.div
        style={reducedMotion ? undefined : { x }}
        className="flex w-max items-center py-3.5 will-change-transform"
      >
        {[0, 1].map((dup) => (
          <div key={dup} className="flex shrink-0 items-center">
            {KEYWORDS.map((word) => (
              <div
                key={`${dup}-${word}`}
                className="flex items-center gap-6 pr-6 tabular-mono text-xs font-bold tracking-[0.12em]"
              >
                <span>{word}</span>
                <span
                  aria-hidden="true"
                  className="inline-block h-1.5 w-1.5 rounded-full bg-[#FF5A1E]"
                />
              </div>
            ))}
          </div>
        ))}
      </motion.div>
    </div>
  )
}
