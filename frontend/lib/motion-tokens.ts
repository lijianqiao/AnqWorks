/**
 * AnqWorks 统一物理动效常量（严格遵循 frontend/DESIGN.md v2.0.0 §3）
 *
 * - EXPO_OUT：衬线大标题遮罩升起（0.85s）与内容过渡
 * - SPRING_PRECISION：无过冲精密弹簧，用于 Motion `layoutId` 布局切换
 */

export const EXPO_OUT = [0.16, 1, 0.3, 1] as const
export const EASE_DRAWER = [0.32, 0.72, 0, 1] as const

export const SPRING_PRECISION = {
  type: "spring" as const,
  stiffness: 300,
  damping: 32,
  mass: 0.8,
}

/** 兼容过渡别名（后续组件重构完毕后移除） */
export const SPRING_SNAPPY = SPRING_PRECISION
