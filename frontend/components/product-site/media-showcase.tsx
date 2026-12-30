"use client"

/**
 * 独立产品官网多图与演示视频展示器（MediaShowcase）
 *
 * 实现流程：
 * 1. 接收 `resolveVisualMediaItems` 标准化后的媒体列表（图片或 mp4/webm 短片）；
 * 2. 多项时渲染顶部轻量分段切换 Tab；单项时直接呈现画面，不额外增加界面噪音；
 * 3. 图片支持点击全屏灯箱查看高清细节（Esc 退出、左右方向键切换多图、打开时锁定背景滚动）；
 * 4. 视频默认静音循环播放，并尊重系统 `prefers-reduced-motion: reduce` 偏好（减少动态时不自动播放）。
 */

import { useEffect, useMemo, useRef, useState } from "react"
import { createPortal } from "react-dom"
import type { ProductSiteMediaItem } from "@/lib/types"

interface MediaShowcaseProps {
  items: ProductSiteMediaItem[]
  productName: string
  mediaClassName?: string
  showCaption?: boolean
}

export function MediaShowcase({
  items,
  productName,
  mediaClassName = "w-full max-h-[540px] object-contain mx-auto",
  showCaption = true,
}: MediaShowcaseProps) {
  const [activeIndex, setActiveIndex] = useState(0)
  const [lightboxOpen, setLightboxOpen] = useState(false)
  const videoRef = useRef<HTMLVideoElement | null>(null)

  const safeIndex = activeIndex < items.length ? activeIndex : 0
  const current = items[safeIndex]

  const imageIndexes = useMemo(
    () =>
      items
        .map((item, idx) => (item.kind === "image" ? idx : -1))
        .filter((idx) => idx >= 0),
    [items]
  )

  // 尊重系统减少动态效果设置，仅在非 reduced-motion 状态下自动静音播放演示视频
  useEffect(() => {
    const video = videoRef.current
    if (!video || current?.kind !== "video") return
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    if (!prefersReduced) {
      video.play().catch(() => {
        // 浏览器拦截自动播放时保留原生控件供用户手动点击播放
      })
    }
  }, [current?.kind, current?.url])

  // 灯箱键盘快捷键与滚动锁定
  useEffect(() => {
    if (!lightboxOpen) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = "hidden"

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setLightboxOpen(false)
      } else if (e.key === "ArrowRight" && imageIndexes.length > 1) {
        setActiveIndex((prev) => {
          const pos = imageIndexes.indexOf(prev)
          const nextPos = pos === -1 ? 0 : (pos + 1) % imageIndexes.length
          return imageIndexes[nextPos]
        })
      } else if (e.key === "ArrowLeft" && imageIndexes.length > 1) {
        setActiveIndex((prev) => {
          const pos = imageIndexes.indexOf(prev)
          const nextPos =
            pos === -1
              ? 0
              : (pos - 1 + imageIndexes.length) % imageIndexes.length
          return imageIndexes[nextPos]
        })
      }
    }

    window.addEventListener("keydown", onKeyDown)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener("keydown", onKeyDown)
    }
  }, [lightboxOpen, imageIndexes])

  if (!current) return null

  function stepLightbox(delta: 1 | -1) {
    if (imageIndexes.length <= 1) return
    const pos = imageIndexes.indexOf(safeIndex)
    const nextPos =
      pos === -1
        ? 0
        : (pos + delta + imageIndexes.length) % imageIndexes.length
    setActiveIndex(imageIndexes[nextPos])
  }

  return (
    <div className="space-y-3">
      {/* 多项时渲染场景切换 Tab */}
      {items.length > 1 && (
        <div
          role="tablist"
          aria-label={`${productName} 界面预览切换`}
          className="flex flex-wrap items-center justify-center gap-1.5"
        >
          {items.map((item, idx) => {
            const active = idx === safeIndex
            const label =
              item.label.trim() ||
              (item.kind === "video" ? `演示视频 ${idx + 1}` : `视图 ${idx + 1}`)
            return (
              <button
                key={`${item.url}-${idx}`}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveIndex(idx)}
                className={`h-8 px-3 rounded-site-button text-[12.5px] font-medium transition-colors inline-flex items-center gap-1.5 cursor-pointer ${
                  active
                    ? "bg-site-ink text-site-bg"
                    : "bg-site-surface text-site-muted hover:text-site-ink border border-site-line"
                }`}
              >
                {item.kind === "video" && (
                  <span aria-hidden="true" className="text-[10px] leading-none">
                    ▶
                  </span>
                )}
                <span>{label}</span>
              </button>
            )
          })}
        </div>
      )}

      {/* 当前媒体画面 */}
      <div className="relative group">
        {current.kind === "video" ? (
          <video
            key={current.url}
            ref={videoRef}
            src={current.url}
            poster={current.poster_url || undefined}
            muted
            loop
            playsInline
            controls
            preload="metadata"
            className={mediaClassName}
          />
        ) : (
          <button
            type="button"
            onClick={() => setLightboxOpen(true)}
            aria-label={`放大查看 ${current.label || productName} 截图`}
            className="block w-full cursor-zoom-in focus:outline-none focus-visible:ring-2 focus-visible:ring-site-accent rounded-[inherit]"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={current.url}
              alt={current.label || `${productName} 界面预览`}
              className={mediaClassName}
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute right-3 bottom-3 px-2.5 py-1 rounded-full bg-black/65 text-white text-[11.5px] opacity-0 group-hover:opacity-100 transition-opacity backdrop-blur-xs"
            >
              点击放大
            </span>
          </button>
        )}
      </div>

      {/* 可选图注 */}
      {showCaption && current.caption.trim() && (
        <p className="text-center text-[13px] text-site-muted">
          {current.caption}
        </p>
      )}

      {/* 全屏图片放大灯箱（通过 Portal 挂到 body，避免受父级 transform 入场动效裁切） */}
      {lightboxOpen &&
        current.kind === "image" &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`${current.label || productName} 高清预览`}
            onClick={() => setLightboxOpen(false)}
            className="fixed inset-0 z-[100] bg-black/88 backdrop-blur-xs flex items-center justify-center p-4 sm:p-8"
          >
            <button
              type="button"
              onClick={() => setLightboxOpen(false)}
              aria-label="关闭大图预览"
              className="absolute top-4 right-4 h-10 w-10 rounded-full bg-white/12 hover:bg-white/22 text-white text-lg inline-flex items-center justify-center transition-colors cursor-pointer"
            >
              ✕
            </button>

            {imageIndexes.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation()
                    stepLightbox(-1)
                  }}
                  aria-label="上一张截图"
                  className="absolute left-3 sm:left-6 top-1/2 -translate-y-1/2 h-11 w-11 rounded-full bg-white/12 hover:bg-white/22 text-white text-xl inline-flex items-center justify-center transition-colors cursor-pointer"
                >
                  ‹
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation()
                    stepLightbox(1)
                  }}
                  aria-label="下一张截图"
                  className="absolute right-3 sm:right-6 top-1/2 -translate-y-1/2 h-11 w-11 rounded-full bg-white/12 hover:bg-white/22 text-white text-xl inline-flex items-center justify-center transition-colors cursor-pointer"
                >
                  ›
                </button>
              </>
            )}

            <div
              onClick={(e) => e.stopPropagation()}
              className="max-w-[94vw] max-h-[88vh] flex flex-col items-center gap-3"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={current.url}
                alt={current.label || `${productName} 界面预览`}
                className="max-w-full max-h-[80vh] object-contain rounded-[8px] shadow-2xl"
              />
              {(current.label || current.caption) && (
                <div className="text-center text-[13px] text-white/80">
                  {current.label && (
                    <span className="font-medium text-white mr-2">
                      {current.label}
                    </span>
                  )}
                  {current.caption}
                </div>
              )}
            </div>
          </div>,
          document.body
        )}
    </div>
  )
}
