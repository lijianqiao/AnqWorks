/**
 * 3D 雕塑舞台按需动态加载包装器（Global3DWrapper）
 *
 * 使用 `next/dynamic(..., { ssr: false })` 确保 Three.js 永不阻塞首屏 SSR 与 LCP，
 * 加载完成前无缝占位 `StaticSculptureFallback`，零布局抖动。
 */
"use client"

import dynamic from "next/dynamic"
import { StaticSculptureFallback } from "./static-sculpture-fallback"

const SculptureScene = dynamic(() => import("./sculpture-scene"), {
  ssr: false,
  loading: () => <StaticSculptureFallback />,
})

export function Global3DWrapper() {
  return <SculptureScene />
}
