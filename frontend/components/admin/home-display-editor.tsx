/**
 * 首页展示策展编辑器（供 /admin「首页展示」工作区使用）
 *
 * 功能说明：
 * 1. 分别配置「首页作品与 Live Inspection」「首页长文目录」「首页随笔手记」三块展示策略；
 * 2. 每块均支持设置最多展示数量（0~50）、勾选要展示的具体条目、通过上移/下移按钮自定义顺序；
 * 3. 清空精选列表即自动回退为“按原有权重/发布时间自动取前 N 条”，避免空窗。
 */
"use client"

import Link from "next/link"
import type { AdminProductItem, HomeDisplayConfig, Post } from "@/lib/types"

interface CurationItem {
  id: string
  title: string
  meta: string
  isPublished: boolean
}

interface CurationPanelProps {
  title: string
  description: string
  limit: number
  selectedIds: string[]
  items: CurationItem[]
  onChangeLimit: (nextLimit: number) => void
  onChangeSelectedIds: (nextIds: string[]) => void
}

function CurationPanel({
  title,
  description,
  limit,
  selectedIds,
  items,
  onChangeLimit,
  onChangeSelectedIds,
}: CurationPanelProps) {
  const byId = new Map(items.map((item) => [item.id, item]))
  const selectedSet = new Set(selectedIds)
  const publishedItems = items.filter((item) => item.isPublished)
  const availableItems = publishedItems.filter((item) => !selectedSet.has(item.id))

  function moveItem(index: number, delta: -1 | 1) {
    const target = index + delta
    if (target < 0 || target >= selectedIds.length) return
    const next = [...selectedIds]
    const [moved] = next.splice(index, 1)
    next.splice(target, 0, moved)
    onChangeSelectedIds(next)
  }

  function removeItem(id: string) {
    onChangeSelectedIds(selectedIds.filter((item) => item !== id))
  }

  function addItem(id: string) {
    if (selectedSet.has(id)) return
    onChangeSelectedIds([...selectedIds, id])
  }

  const isAutoMode = selectedIds.length === 0

  return (
    <section className="rounded-[12px] border border-[#e6dfd8] bg-[#faf9f5] p-5 sm:p-6 space-y-5">
      {/* 头部标题、数量上限与快捷模式切换 */}
      <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-[#e6dfd8]">
        <div className="space-y-1 max-w-xl">
          <h3 className="text-base font-medium text-[#141413]">{title}</h3>
          <p className="text-xs text-[#6c6a64] leading-relaxed">{description}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <label className="inline-flex items-center gap-2 text-xs text-[#6c6a64]">
            <span>展示上限</span>
            <input
              type="number"
              min={0}
              max={50}
              value={limit}
              onChange={(e) => {
                const parsed = Number(e.target.value)
                const safe = Number.isFinite(parsed)
                  ? Math.max(0, Math.min(50, Math.trunc(parsed)))
                  : 0
                onChangeLimit(safe)
              }}
              className="w-16 px-2.5 py-1.5 rounded-md bg-white border border-[#e6dfd8] text-sm tabular-mono text-[#141413] text-center"
            />
          </label>

          <button
            type="button"
            disabled={isAutoMode}
            onClick={() => onChangeSelectedIds([])}
            className="px-2.5 py-1.5 rounded-[8px] border border-[#e6dfd8] bg-white hover:bg-[#efe9de] text-xs text-[#141413] disabled:opacity-45 cursor-pointer"
          >
            恢复自动模式
          </button>

          <button
            type="button"
            disabled={publishedItems.length === 0}
            onClick={() =>
              onChangeSelectedIds(publishedItems.map((item) => item.id))
            }
            className="px-2.5 py-1.5 rounded-[8px] bg-[#efe9de] hover:bg-[#e8e0d2] text-xs text-[#141413] disabled:opacity-45 cursor-pointer"
          >
            导入全部公开项 ({publishedItems.length})
          </button>
        </div>
      </div>

      {/* 左右分栏：左侧已选排序 / 右侧可选内容池 */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        {/* 左列：已选排序列表 */}
        <div className="rounded-[10px] border border-[#e6dfd8] bg-white p-4 space-y-3">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-medium text-[#141413]">
              {isAutoMode
                ? `自动模式（按默认顺序展示前 ${limit} 项）`
                : `手动精选与排序（已选 ${selectedIds.length} 项，生效前 ${Math.min(selectedIds.length, limit)} 项）`}
            </span>
            <span className="tabular-mono text-[11px] text-[#8e8b82]">
              ORDER
            </span>
          </div>

          {isAutoMode ? (
            <div className="rounded-[8px] border border-dashed border-[#d6cdc4] bg-[#faf9f5] px-4 py-6 text-center space-y-1.5">
              <p className="text-xs text-[#3d3d3a]">
                当前未手动指定，首页将自动展示前{" "}
                <strong className="tabular-mono">{limit}</strong> 项已公开内容。
              </p>
              <p className="text-[11px] text-[#8e8b82]">
                从右侧点击「+ 加入」或上方「导入全部公开项」即可自由挑选与排序。
              </p>
            </div>
          ) : (
            <div className="space-y-2 max-h-[300px] overflow-y-auto anq-scroll pr-1">
              {selectedIds.map((id, idx) => {
                const found = byId.get(id)
                const overLimit = idx >= limit
                return (
                  <div
                    key={id}
                    className={`rounded-[8px] border px-3 py-2.5 flex items-center justify-between gap-3 ${
                      overLimit
                        ? "border-[#e6dfd8] bg-[#f5f0e8]/60 opacity-65"
                        : "border-[#e6dfd8] bg-[#faf9f5]"
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`tabular-mono text-[11px] px-1.5 py-0.5 rounded shrink-0 ${
                          overLimit
                            ? "bg-[#e6dfd8] text-[#6c6a64]"
                            : "bg-[#181715] text-[#faf9f5]"
                        }`}
                      >
                        {String(idx + 1).padStart(2, "0")}
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-medium text-[#141413] truncate">
                            {found ? found.title : `已删除条目 (${id.slice(0, 8)})`}
                          </span>
                          {found && !found.isPublished && (
                            <span className="tabular-mono text-[10px] px-1.5 py-0.5 rounded bg-[#efe9de] text-[#cc785c] shrink-0">
                              草稿
                            </span>
                          )}
                          {overLimit && (
                            <span className="tabular-mono text-[10px] px-1.5 py-0.5 rounded bg-[#efe9de] text-[#6c6a64] shrink-0">
                              超出上限
                            </span>
                          )}
                        </div>
                        {found && (
                          <div className="tabular-mono text-[11px] text-[#8e8b82] truncate">
                            {found.meta}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveItem(idx, -1)}
                        title="上移"
                        className="h-7 w-7 rounded border border-[#e6dfd8] bg-white hover:bg-[#efe9de] text-xs text-[#141413] disabled:opacity-35 cursor-pointer"
                      >
                        ↑
                      </button>
                      <button
                        type="button"
                        disabled={idx === selectedIds.length - 1}
                        onClick={() => moveItem(idx, 1)}
                        title="下移"
                        className="h-7 w-7 rounded border border-[#e6dfd8] bg-white hover:bg-[#efe9de] text-xs text-[#141413] disabled:opacity-35 cursor-pointer"
                      >
                        ↓
                      </button>
                      <button
                        type="button"
                        onClick={() => removeItem(id)}
                        title="移除"
                        className="h-7 px-2 rounded border border-[#e6dfd8] bg-white hover:bg-[#fdf2f2] hover:text-[#c64545] text-xs text-[#6c6a64] cursor-pointer"
                      >
                        ×
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* 右列：可添加的已公开内容池 */}
        <div className="rounded-[10px] border border-[#e6dfd8] bg-white p-4 space-y-3">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-medium text-[#141413]">
              可添加的已公开内容（{availableItems.length}）
            </span>
            <span className="tabular-mono text-[11px] text-[#8e8b82]">
              POOL
            </span>
          </div>

          {availableItems.length === 0 ? (
            <div className="rounded-[8px] border border-dashed border-[#e6dfd8] bg-[#faf9f5] px-4 py-6 text-center text-xs text-[#8e8b82]">
              {publishedItems.length === 0
                ? "暂无已公开条目"
                : "所有已公开条目均已加入左侧顺序列表"}
            </div>
          ) : (
            <div className="space-y-2 max-h-[300px] overflow-y-auto anq-scroll pr-1">
              {availableItems.map((item) => (
                <div
                  key={item.id}
                  className="rounded-[8px] border border-[#e6dfd8] bg-[#faf9f5] px-3 py-2 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-[#141413] truncate">
                      {item.title}
                    </div>
                    <div className="tabular-mono text-[11px] text-[#8e8b82] truncate">
                      {item.meta}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => addItem(item.id)}
                    className="shrink-0 h-7 px-2.5 rounded-[6px] bg-[#181715] hover:bg-[#2a2825] text-[#faf9f5] text-xs cursor-pointer"
                  >
                    + 加入
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  )
}

interface HomeDisplayEditorProps {
  config: HomeDisplayConfig
  products: AdminProductItem[]
  posts: Post[]
  busy: boolean
  onChange: (next: HomeDisplayConfig) => void
  onSave: () => void
}

export function HomeDisplayEditor({
  config,
  products,
  posts,
  busy,
  onChange,
  onSave,
}: HomeDisplayEditorProps) {
  const productItems: CurationItem[] = products.map((p) => ({
    id: p.id,
    title: p.name,
    meta: `/${p.slug}${p.latest_version ? ` · ${p.latest_version}` : ""}`,
    isPublished: p.is_published,
  }))

  const articleItems: CurationItem[] = posts
    .filter((p) => p.kind === "article")
    .map((p) => ({
      id: p.id,
      title: p.title,
      meta: `${(p.published_at || p.created_at).slice(0, 10)} · /${p.slug}`,
      isPublished: p.is_published,
    }))

  const noteItems: CurationItem[] = posts
    .filter((p) => p.kind === "note")
    .map((p) => ({
      id: p.id,
      title: p.title,
      meta: `${(p.published_at || p.created_at).slice(0, 10)}${
        p.tags.length > 0 ? ` · #${p.tags.join(" #")}` : ""
      }`,
      isPublished: p.is_published,
    }))

  return (
    <div className="w-full space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#e6dfd8]">
        <div>
          <h2 className="font-serif text-2xl font-normal text-[#141413]">
            首页展示策展配置
          </h2>
          <p className="text-xs text-[#6c6a64] mt-1">
            控制首页呈现的作品（同步作用于作品矩阵与 Live Inspection）、长文与随笔的数量与排序；其余已公开内容仍可通过 ⌘K 与独立链接访问。
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            href="/"
            target="_blank"
            className="px-3 py-2 rounded-[8px] border border-[#e6dfd8] bg-[#faf9f5] hover:bg-[#efe9de] text-xs text-[#141413]"
          >
            预览首页 ↗
          </Link>
          <button
            type="button"
            disabled={busy}
            onClick={onSave}
            className="press-btn px-4 py-2 rounded-[8px] bg-[#cc785c] hover:bg-[#a9583e] text-white text-xs font-medium disabled:opacity-50"
          >
            保存首页展示配置
          </button>
        </div>
      </div>

      <CurationPanel
        title="1. 首页作品展示（同步驱动 Selected Works 与 Live Inspection）"
        description="作品过多时可在此精选要在首页展示的重点项目并排好先后顺序，顶部卡片与下方 Live Inspection 交互标签页保持完全一致。"
        limit={config.products_limit}
        selectedIds={config.featured_product_ids}
        items={productItems}
        onChangeLimit={(products_limit) =>
          onChange({ ...config, products_limit })
        }
        onChangeSelectedIds={(featured_product_ids) =>
          onChange({ ...config, featured_product_ids })
        }
      />

      <CurationPanel
        title="2. 首页长文目录（Writing & Journal 左侧）"
        description="控制首页展示几篇长文、具体展示哪几篇以及展示先后顺序。"
        limit={config.articles_limit}
        selectedIds={config.featured_article_ids}
        items={articleItems}
        onChangeLimit={(articles_limit) =>
          onChange({ ...config, articles_limit })
        }
        onChangeSelectedIds={(featured_article_ids) =>
          onChange({ ...config, featured_article_ids })
        }
      />

      <CurationPanel
        title="3. 首页随笔手记（LOGBOOK 右侧时间轴）"
        description="控制首页右侧随笔卡片展示几条、具体展示哪几条以及展示先后顺序。"
        limit={config.notes_limit}
        selectedIds={config.featured_note_ids}
        items={noteItems}
        onChangeLimit={(notes_limit) => onChange({ ...config, notes_limit })}
        onChangeSelectedIds={(featured_note_ids) =>
          onChange({ ...config, featured_note_ids })
        }
      />

      <div className="pt-2 flex justify-end">
        <button
          type="button"
          disabled={busy}
          onClick={onSave}
          className="press-btn px-5 py-2.5 rounded-lg bg-[#cc785c] hover:bg-[#a9583e] text-white text-sm font-medium disabled:opacity-50"
        >
          保存首页展示配置并更新前台
        </button>
      </div>
    </div>
  )
}
