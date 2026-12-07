/**
 * 刊物衬线大标题遮罩切割入场组件（Masked Text Reveal，对齐 DESIGN.md v2.0.0 §3.2）
 *
 * 实现流程：
 * 1. 每行标题包在 `overflow-hidden` 无形遮罩内，从 `translateY(112%)` 垂直升至 `0`（无倾斜角，克制平稳）；
 * 2. 使用统一高阻尼缓动 `EXPO_OUT`（`[0.16, 1, 0.3, 1]`），总时长控制在 `0.85s` 左右；
 * 3. 仅在首屏挂载播放一次；系统开启 `prefers-reduced-motion: reduce` 时直接静止呈现。
 */
"use client"

import { motion, useReducedMotion } from "motion/react"
import { EXPO_OUT } from "@/lib/motion-tokens"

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
  delayStart = 0.04,
}: SplitRevealProps) {
  const reducedMotion = useReducedMotion()

  return (
    <span className={`block ${className ?? ""}`}>
      {lines.map((line, index) => (
        <span
          key={`${line}-${index}`}
          className="block overflow-hidden py-[0.05em] -my-[0.05em]"
        >
          <motion.span
            className={`block ${lineClassName ?? ""}`}
            initial={
              reducedMotion
                ? { y: "0%", opacity: 1 }
                : { y: "112%", opacity: 0.01 }
            }
            animate={{ y: "0%", opacity: 1 }}
            transition={
              reducedMotion
                ? { duration: 0 }
                : {
                    duration: 0.72,
                    delay: delayStart + index * 0.075,
                    ease: EXPO_OUT,
                  }
            }
          >
            {line}
          </motion.span>
        </span>
      ))}
    </span>
  )
}
