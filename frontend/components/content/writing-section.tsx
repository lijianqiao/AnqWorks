/**
 * 刊物编辑风文章目录 + 暖米色随笔卡 + 16px 圆角奶油阅读弹窗（WritingSection）
 *
 * 严格对齐 frontend/DESIGN.md v2.0.0：
 * - 左侧 `#e6dfd8` 细线分割的长文目录，标题采用 400 细字重衬线体；
 * - 点击任意文章/随笔通过 `createPortal` 弹出 `16px` 圆角 `#faf9f5` 阅读弹窗（严格盖过 64px 顶栏），
 *   顶部附带「独立阅读页 ↗」链接与 `ESC` 关闭；
 * - 右侧随笔近况收纳在无阴影 `#efe9de`（surface-card）暖米色卡片中。
 */
"use client"

import { useEffect } from "react"
import { createPortal } from "react-dom"
import Link from "next/link"
import { AnimatePresence, motion, useReducedMotion } from "motion/react"
import type { Post } from "@/lib/types"
import { EXPO_OUT } from "@/lib/motion-tokens"
import { MarkdownView } from "./markdown-view"

interface WritingSectionProps {
  articles: Post[]
  notes: Post[]
  activePost: Post | null
  onOpenPost: (post: Post) => void
  onClosePost: () => void
}

function formatDate(iso: string | null | undefined): string {
  if (!iso) return "DRAFT"
  return iso.slice(0, 10)
}

export function WritingSection({
  articles,
  notes,
  activePost,
  onOpenPost,
  onClosePost,
}: WritingSectionProps) {
  const reducedMotion = useReducedMotion()

  useEffect(() => {
    if (!activePost) return
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClosePost()
    }
    const prevHtmlOverflow = document.documentElement.style.overflow
    const prevBodyOverflow = document.body.style.overflow
    document.documentElement.style.overflow = "hidden"
    document.body.style.overflow = "hidden"
    window.addEventListener("keydown", onKeyDown)
    return () => {
      document.documentElement.style.overflow = prevHtmlOverflow
      document.body.style.overflow = prevBodyOverflow
      window.removeEventListener("keydown", onKeyDown)
    }
  }, [activePost, onClosePost])

  return (
    <>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-14">
        {/* 左 7 列：细线分割长文索引 */}
        <div className="lg:col-span-7 border-t border-[#e6dfd8]">
          {articles.length === 0 ? (
            <p className="py-8 text-sm text-[#6c6a64]">暂无已发布长文</p>
          ) : (
            <div className="divide-y divide-[#e6dfd8]">
              {articles.map((post) => (
                <article
                  key={post.id}
                  className="group py-6 flex flex-col sm:flex-row sm:items-start justify-between gap-3 sm:gap-6"
                >
                  <button
                    type="button"
                    onClick={() => onOpenPost(post)}
                    className="text-left flex-1 min-w-0 space-y-2 transition-[padding] duration-200 hover:pl-1.5"
                  >
                    <div className="flex items-center gap-2.5 flex-wrap tabular-mono text-xs text-[#6c6a64]">
                      {post.is_pinned && (
                        <span className="px-2 py-0.5 rounded-full bg-[#efe9de] text-[#141413] text-[11px]">
                          PINNED
                        </span>
                      )}
                      {post.tags.map((tag) => (
                        <span key={tag}>#{tag}</span>
                      ))}
                    </div>

                    <h3 className="font-serif text-[24px] font-normal leading-[1.25] tracking-[-0.2px] text-[#141413] group-hover:text-[#cc785c] transition-colors">
                      {post.title}
                    </h3>

                    {post.summary && (
                      <p className="text-[14px] leading-[1.6] text-[#6c6a64] line-clamp-2">
                        {post.summary}
                      </p>
                    )}
                  </button>

                  <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0 pt-0.5">
                    <time className="tabular-mono text-xs text-[#6c6a64]">
                      {formatDate(post.published_at || post.created_at)}
                    </time>
                    <Link
                      href={`/posts/${post.slug}`}
                      className="editorial-link tabular-mono text-xs"
                    >
                      独立页 ↗
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>

        {/* 右 5 列：无阴影暖米色随笔卡片 */}
        <aside className="lg:col-span-5 h-fit rounded-[12px] bg-[#efe9de] p-7 space-y-5">
          <div className="flex items-center justify-between">
            <span className="caption-upper text-[#141413]">
              NOTES · 随笔近况
            </span>
            <span className="tabular-mono text-[11px] text-[#6c6a64]">
              {notes.length} 条
            </span>
          </div>

          {notes.length === 0 ? (
            <p className="text-sm text-[#6c6a64]">暂无随笔</p>
          ) : (
            <div className="divide-y divide-[#e6dfd8]">
              {notes.map((note) => (
                <div
                  key={note.id}
                  className="py-4 first:pt-0 last:pb-0 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <time className="tabular-mono text-[11px] text-[#6c6a64]">
                      {formatDate(note.published_at || note.created_at)}
                    </time>
                    <button
                      type="button"
                      onClick={() => onOpenPost(note)}
                      className="editorial-link tabular-mono text-[11px]"
                    >
                      展开
                    </button>
                  </div>
                  <h4 className="text-[15px] font-medium text-[#141413]">
                    {note.title}
                  </h4>
                  <p className="text-[14px] leading-[1.6] text-[#3d3d3a]">
                    {note.summary || note.content_md}
                  </p>
                </div>
              ))}
            </div>
          )}
        </aside>
      </div>

      {/* Portal 挂载至 body 的 16px 圆角奶油阅读弹窗（z-[65] 严格盖过 64px 顶栏） */}
      {typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {activePost && (
              <motion.div
                data-lenis-prevent
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: reducedMotion ? 0.12 : 0.18 }}
                onClick={onClosePost}
                className="fixed inset-0 z-[65] flex items-start justify-center bg-[#141413]/35 backdrop-blur-[3px] pt-[8vh] pb-8 px-4 overscroll-contain"
                role="dialog"
                aria-modal="true"
                aria-label={activePost.title}
              >
                <motion.article
                  data-lenis-prevent
                  initial={
                    reducedMotion
                      ? { opacity: 0 }
                      : { opacity: 0, y: 12, scale: 0.98 }
                  }
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={
                    reducedMotion
                      ? { opacity: 0 }
                      : { opacity: 0, y: 8, scale: 0.99 }
                  }
                  transition={
                    reducedMotion
                      ? { duration: 0.12 }
                      : { duration: 0.28, ease: EXPO_OUT }
                  }
                  onClick={(e) => e.stopPropagation()}
                  className="w-full max-w-[680px] max-h-[82vh] overflow-y-auto overscroll-contain anq-scroll rounded-[16px] border border-[#e6dfd8] bg-[#faf9f5] text-[#141413] shadow-[0_20px_48px_rgba(20,20,19,0.12)]"
                >
                  <div className="sticky top-0 z-10 flex items-center justify-between gap-4 px-7 py-4 border-b border-[#e6dfd8] bg-[#faf9f5]/95 backdrop-blur-sm">
                    <div className="flex items-center gap-2.5 tabular-mono text-xs text-[#6c6a64]">
                      <span className="px-2.5 py-0.5 rounded-full bg-[#efe9de] text-[#141413] uppercase">
                        {activePost.kind}
                      </span>
                      <span>
                        {formatDate(
                          activePost.published_at || activePost.created_at
                        )}
                      </span>
                    </div>

                    <div className="flex items-center gap-3">
                      <Link
                        href={`/posts/${activePost.slug}`}
                        className="editorial-link tabular-mono text-xs"
                      >
                        独立阅读页 ↗
                      </Link>
                      <button
                        type="button"
                        onClick={onClosePost}
                        className="press-btn h-8 px-2.5 rounded-[6px] border border-[#e6dfd8] bg-[#efe9de] text-xs tabular-mono text-[#141413] hover:bg-[#e8e0d2]"
                      >
                        ESC
                      </button>
                    </div>
                  </div>

                  <div className="px-7 sm:px-9 py-7 space-y-6">
                    <header className="space-y-3 border-b border-[#e6dfd8] pb-5">
                      <h2 className="display-md text-[#141413]">
                        {activePost.title}
                      </h2>
                      {activePost.tags.length > 0 && (
                        <div className="flex flex-wrap gap-2">
                          {activePost.tags.map((tag) => (
                            <span
                              key={tag}
                              className="tabular-mono text-[11px] px-2.5 py-0.5 rounded-full bg-[#efe9de] text-[#6c6a64]"
                            >
                              #{tag}
                            </span>
                          ))}
                        </div>
                      )}
                    </header>

                    <MarkdownView content={activePost.content_md} />
                  </div>
                </motion.article>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </>
  )
}
