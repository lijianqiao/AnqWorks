/**
 * AnqWorks 统一物理动效常量（严格遵循 docs/frontend-design.md §4）
 *
 * 全站所有 Motion / GSAP 动效共享这两套参数，保证整站如同一套精密机械协同运动：
 * - EXPO_OUT：文字遮罩入场、抽屉展开、共享形变
 * - SPRING_SNAPPY：layoutId 滑块形变、磁吸回弹
 */

export const EXPO_OUT = [0.16, 1, 0.3, 1] as const
export const EASE_DRAWER = [0.32, 0.72, 0, 1] as const

export const SPRING_SNAPPY = {
  type: "spring" as const,
  stiffness: 300,
  damping: 30,
  mass: 1,
}
