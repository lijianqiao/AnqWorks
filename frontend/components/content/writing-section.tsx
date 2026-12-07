/**
 * 瑞士编辑风文章目录 + 动态随笔流 + 右侧滑出阅读抽屉（WritingSection）
 *
 * 设计要点：
 * - 去卡片汤：左 7 列文章采用无框 1px 发丝水平分割线；右 5 列随笔采用清爽时间轴流；
 * - 点击任意文章打开右侧滑出抽屉（使用统一 `EASE_DRAWER` 曲线，420ms，对称进出，支持 ESC 关闭）；
 * - 抽屉顶部提供「独立阅读页 ↗」直链至 `/posts/[slug]`，兼顾首页速览与直链分享。
 */
"use client"

import { useEffect } from "react"
import { createPortal } from "react-dom"
import Link from "next/link"
import { AnimatePresence, motion, useReducedMotion } from "motion/react"
import type { Post } from "@/lib/types"
import { EASE_DRAWER } from "@/lib/motion-tokens"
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
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [activePost, onClosePost])

  return (
    <>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-14">
        {/* 左 7 列：瑞士无框长文索引 */}
        <div className="lg:col-span-7">
          <div className="flex items-baseline justify-between pb-4 border-b border-[#0A5D3A]/20">
            <h3 className="tabular-mono text-xs font-bold uppercase tracking-[0.1em] text-[#0A5D3A]">
              长文归档 · ARTICLES
            </h3>
            <span className="tabular-mono text-xs text-[#5C7469]">
              {articles.length} 篇
            </span>
          </div>

          <div className="divide-y divide-[#0A5D3A]/14">
            {articles.length === 0 ? (
              <p className="py-8 text-sm text-[#5C7469]">暂无已发布长文</p>
            ) : (
              articles.map((post) => (
                <article
                  key={post.id}
                  className="group py-5 flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 sm:gap-6"
                >
                  <button
                    type="button"
                    onClick={() => onOpenPost(post)}
                    className="text-left flex-1 min-w-0 space-y-1.5"
                  >
                    <div className="flex items-center gap-2.5 flex-wrap">
                      {post.is_pinned && (
                        <span className="tabular-mono text-[10px] font-bold px-2 py-0.5 rounded bg-[#E1F45B] text-[#0A5D3A]">
                          PINNED
                        </span>
                      )}
                      <h4 className="text-[18px] sm:text-[19px] font-semibold leading-[1.35] tracking-[-0.015em] text-[#0A5D3A] group-hover:text-[#FF5A1E] transition-colors">
                        {post.title}
                      </h4>
                    </div>
                    {post.summary && (
                      <p className="text-sm leading-relaxed text-[#5C7469] line-clamp-2">
                        {post.summary}
                      </p>
                    )}
                    {post.tags.length > 0 && (
                      <div className="flex flex-wrap gap-2 pt-1">
                        {post.tags.map((tag) => (
                          <span
                            key={tag}
                            className="tabular-mono text-[11px] text-[#5C7469]"
                          >
                            #{tag}
                          </span>
                        ))}
                      </div>
                    )}
                  </button>

                  <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
                    <time className="tabular-mono text-xs text-[#5C7469]">
                      {formatDate(post.published_at || post.created_at)}
                    </time>
                    <Link
                      href={`/posts/${post.slug}`}
                      className="tabular-mono text-xs text-[#0A5D3A] opacity-70 hover:opacity-100 hover:text-[#FF5A1E]"
                    >
                      独立页 ↗
                    </Link>
                  </div>
                </article>
              ))
            )}
          </div>
        </div>

        {/* 右 5 列：动态随笔时间轴 */}
        <div className="lg:col-span-5">
          <div className="flex items-baseline justify-between pb-4 border-b border-[#0A5D3A]/20">
            <h3 className="tabular-mono text-xs font-bold uppercase tracking-[0.1em] text-[#0A5D3A]">
              随笔与近况 · NOTES
            </h3>
            <span className="tabular-mono text-xs text-[#5C7469]">
              {notes.length} 条
            </span>
          </div>

          <div className="mt-5 space-y-6 border-l border-[#0A5D3A]/16 pl-5">
            {notes.length === 0 ? (
              <p className="text-sm text-[#5C7469]">暂无随笔</p>
            ) : (
              notes.map((note) => (
                <div key={note.id} className="relative space-y-1.5">
                  <span
                    aria-hidden="true"
                    className="absolute -left-[25px] top-1.5 h-2 w-2 rounded-full bg-[#FF5A1E]"
                  />
                  <div className="flex items-center justify-between gap-2">
                    <time className="tabular-mono text-[11px] text-[#5C7469]">
                      {formatDate(note.published_at || note.created_at)}
                    </time>
                    <button
                      type="button"
                      onClick={() => onOpenPost(note)}
                      className="tabular-mono text-[11px] text-[#0A5D3A] hover:text-[#FF5A1E]"
                    >
                      展开
                    </button>
                  </div>
                  <h4 className="text-[15px] font-semibold text-[#0A5D3A]">
                    {note.title}
                  </h4>
                  <p className="text-sm leading-[1.7] text-[#234235]">
                    {note.summary || note.content_md}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* 右侧对称路径阅读抽屉（Portal 挂载至 body、z-[60] 确保严格盖过 64px 顶栏） */}
      {typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {activePost && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: reducedMotion ? 0.14 : 0.22 }}
                onClick={onClosePost}
                className="fixed inset-0 z-[60] flex justify-end bg-[#063E26]/45 backdrop-blur-[2px]"
                role="dialog"
                aria-modal="true"
                aria-label={activePost.title}
              >
                <motion.aside
                  initial={reducedMotion ? { opacity: 0 } : { x: "100%" }}
                  animate={reducedMotion ? { opacity: 1 } : { x: 0 }}
                  exit={reducedMotion ? { opacity: 0 } : { x: "100%" }}
                  transition={
                    reducedMotion
                      ? { duration: 0.15 }
                      : { duration: 0.42, ease: EASE_DRAWER }
                  }
                  onClick={(e) => e.stopPropagation()}
                  className="h-full w-full max-w-2xl bg-[#F5F5F2] border-l border-[#0A5D3A]/20 flex flex-col shadow-2xl"
                >
                  <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-[#0A5D3A]/14 bg-white">
                    <div className="flex items-center gap-2 tabular-mono text-xs text-[#5C7469]">
                      <span className="px-2 py-0.5 rounded bg-[#E1F45B] text-[#0A5D3A] font-bold uppercase">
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
                        className="u-link tabular-mono text-xs font-semibold text-[#0A5D3A] hover:text-[#FF5A1E]"
                      >
                        独立阅读页 ↗
                      </Link>
                      <button
                        type="button"
                        onClick={onClosePost}
                        className="press-btn h-8 px-2.5 rounded-md border border-[#0A5D3A]/20 text-xs tabular-mono text-[#0A5D3A] hover:border-[#FF5A1E] hover:text-[#FF5A1E]"
                      >
                        ESC
                      </button>
                    </div>
                  </div>

                  <div className="flex-1 overflow-y-auto px-6 sm:px-10 py-8 space-y-6">
                    <header className="space-y-3 border-b border-[#0A5D3A]/14 pb-6">
                      <h2 className="text-2xl sm:text-3xl font-bold tracking-[-0.03em] text-[#0A5D3A] leading-tight">
                        {activePost.title}
                      </h2>
                      {activePost.tags.length > 0 && (
                        <div className="flex flex-wrap gap-2">
                          {activePost.tags.map((tag) => (
                            <span
                              key={tag}
                              className="tabular-mono text-[11px] px-2 py-0.5 rounded bg-[#EAEAE4] text-[#0A5D3A]"
                            >
                              #{tag}
                            </span>
                          ))}
                        </div>
                      )}
                    </header>

                    <MarkdownView content={activePost.content_md} />
                  </div>
                </motion.aside>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </>
  )
}
