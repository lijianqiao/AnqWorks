/**
 * E4A 磁吸按钮组件（MagneticButton）
 *
 * 实现流程：
 * 1. 仅在桌面精细指针设备 `@media (hover: hover) and (pointer: fine)` 且未开启减少动态效果时启用；
 * 2. 监听指针相对按钮中心的偏移量，在 `±8px` 范围内通过统一弹簧 `SPRING_SNAPPY` 吸附；
 * 3. 配合 `.press-btn` 在 pointer-down 瞬间提供 90ms 的 `scale(0.97)` 触觉反馈。
 */
"use client"

import { useRef } from "react"
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from "motion/react"
import { SPRING_SNAPPY } from "@/lib/motion-tokens"

interface MagneticBaseProps {
  children: React.ReactNode
  className?: string
  strength?: number
  ariaLabel?: string
}

type MagneticButtonProps =
  | (MagneticBaseProps & {
      href: string
      target?: string
      rel?: string
      onClick?: () => void
    })
  | (MagneticBaseProps & {
      href?: undefined
      onClick?: () => void
      type?: "button" | "submit" | "reset"
    })

export function MagneticButton(props: MagneticButtonProps) {
  const { children, className = "", strength = 8, ariaLabel } = props
  const reducedMotion = useReducedMotion()
  const ref = useRef<HTMLDivElement | null>(null)
  const rawX = useMotionValue(0)
  const rawY = useMotionValue(0)
  const x = useSpring(rawX, SPRING_SNAPPY)
  const y = useSpring(rawY, SPRING_SNAPPY)

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (reducedMotion || e.pointerType !== "mouse") return
    const el = ref.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const relX = (e.clientX - rect.left) / rect.width - 0.5
    const relY = (e.clientY - rect.top) / rect.height - 0.5
    rawX.set(Math.max(-strength, Math.min(strength, relX * strength * 2)))
    rawY.set(Math.max(-strength, Math.min(strength, relY * strength * 2)))
  }

  function handlePointerLeave() {
    rawX.set(0)
    rawY.set(0)
  }

  return (
    <motion.div
      ref={ref}
      style={reducedMotion ? undefined : { x, y }}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className="inline-flex"
    >
      {typeof props.href === "string" ? (
        <a
          href={props.href}
          target={props.target}
          rel={props.rel}
          onClick={props.onClick}
          aria-label={ariaLabel}
          className={`press-btn ${className}`}
        >
          {children}
        </a>
      ) : (
        <button
          type={props.type ?? "button"}
          onClick={props.onClick}
          aria-label={ariaLabel}
          className={`press-btn ${className}`}
        >
          {children}
        </button>
      )}
    </motion.div>
  )
}
