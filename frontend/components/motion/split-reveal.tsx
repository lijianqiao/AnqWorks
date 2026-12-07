/**
 * E2 文本遮罩斜切入场组件（SplitReveal）
 *
 * 实现流程：
 * 1. 将传入的文字行/词组包在 `overflow-hidden` 裁剪盒中，形成瑞士排版般的“地平线升起”效果；
 * 2. 使用全站统一的 Expo Out 曲线 `[0.16, 1, 0.3, 1]`，从 `translateY(118%) rotate(3.2deg)` 升至 `0`；
 * 3. 总入场时长严格控制在 0.8s–1.1s 之间，仅在首屏加载播放一次；开启系统“减少动态效果”时直接静止呈现。
 */
"use client"

import { motion, useReducedMotion } from "motion/react"
import { EXPO_OUT } from "@/lib/motion-tokens"

interface SplitRevealProps {
  lines: string[]
  className?: string
  lineClassName?: string
  accentIndex?: number
  delayStart?: number
}

export function SplitReveal({
  lines,
  className,
  lineClassName,
  accentIndex,
  delayStart = 0.06,
}: SplitRevealProps) {
  const reducedMotion = useReducedMotion()

  return (
    <span className={`block ${className ?? ""}`}>
      {lines.map((line, index) => {
        const isAccent = accentIndex === index
        return (
          <span
            key={`${line}-${index}`}
            className="block overflow-hidden py-[0.06em] -my-[0.06em]"
          >
            <motion.span
              className={`block origin-bottom-left ${
                isAccent ? "text-[#FF5A1E]" : ""
              } ${lineClassName ?? ""}`}
              initial={
                reducedMotion
                  ? { y: "0%", rotate: 0, opacity: 1 }
                  : { y: "118%", rotate: 3.2, opacity: 0.01 }
              }
              animate={{ y: "0%", rotate: 0, opacity: 1 }}
              transition={
                reducedMotion
                  ? { duration: 0 }
                  : {
                      duration: 0.76,
                      delay: delayStart + index * 0.065,
                      ease: EXPO_OUT,
                    }
              }
            >
              {line}
            </motion.span>
          </span>
        )
      })}
    </span>
  )
}
