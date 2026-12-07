/**
 * 3D 场景按需动态加载包装器（Global3DWrapper）
 *
 * 使用 `next/dynamic(..., { ssr: false })` 确保 Three.js / WebGL 永不阻塞首屏 SSR 与 LCP。
 */
"use client"

import dynamic from "next/dynamic"

const SculptureScene = dynamic(() => import("./sculpture-scene"), {
  ssr: false,
  loading: () => null,
})

export function Global3DWrapper() {
  return <SculptureScene />
}
