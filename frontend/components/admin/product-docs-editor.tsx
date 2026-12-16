"use client"

/**
 * 后台「文档中心」编辑器（产品子标签）
 *
 * 数据流说明：
 * 1. 接收当前产品 `productId`、`productSlug` 与该产品的全部文档列表 `docs`（含草稿）；
 * 2. 左侧展示文档列表（分类、排序、发布状态）与 `+ 新建文档`；
 * 3. 右侧编辑标题、slug、分类（带快捷预设）、排序权重、摘要、Markdown 正文与实时预览，
 *    支持直传截图并自动插入 Markdown 图片语法；
 * 4. 所有增删改直接调用 Rust `/api/v1/admin/products/{id}/docs` 并触发父级刷新。
 */

import { useState } from "react"
import Link from "next/link"
import type { ProductDoc, UpsertProductDocInput } from "@/lib/types"
import { DOC_CATEGORY_PRESETS } from "@/lib/product-site"
import {
  createAdminProductDoc,
  deleteAdminProductDoc,
  updateAdminProductDoc,
  uploadAdminAsset,
} from "@/lib/api"
import { MarkdownView } from "@/components/content/markdown-view"

interface ProductDocsEditorProps {
  productId: string
  productSlug: string
  siteEnabled: boolean
  docs: ProductDoc[]
  onRefresh: () => Promise<void>
  onNotify: (msg: string) => void
}

const EMPTY_DOC_FORM: UpsertProductDocInput = {
  slug: "",
  category: "快速上手",
  title: "",
  summary: "",
  content_md: "",
  sort_order: 100,
  is_published: true,
}

export function ProductDocsEditor({
  productId,
  productSlug,
  siteEnabled,
  docs,
  onRefresh,
  onNotify,
}: ProductDocsEditorProps) {
  const [selectedDocId, setSelectedDocId] = useState<string | null>(
    docs[0]?.id ?? null
  )
  const [form, setForm] = useState<UpsertProductDocInput>(() =>
    docs[0]
      ? {
          slug: docs[0].slug,
          category: docs[0].category,
          title: docs[0].title,
          summary: docs[0].summary,
          content_md: docs[0].content_md,
          sort_order: docs[0].sort_order,
          is_published: docs[0].is_published,
        }
      : EMPTY_DOC_FORM
  )
  const [previewMd, setPreviewMd] = useState(false)
  const [saving, setSaving] = useState(false)

  function selectDoc(doc: ProductDoc) {
    setSelectedDocId(doc.id)
    setForm({
      slug: doc.slug,
      category: doc.category,
      title: doc.title,
      summary: doc.summary,
      content_md: doc.content_md,
      sort_order: doc.sort_order,
      is_published: doc.is_published,
    })
    setPreviewMd(false)
  }

  function startNewDoc() {
    setSelectedDocId(null)
    setForm({
      ...EMPTY_DOC_FORM,
      sort_order: (docs.length + 1) * 10,
    })
    setPreviewMd(false)
  }

  async function handleSave() {
    if (!form.title.trim() || !form.slug.trim()) {
      onNotify("请填写文档标题与 URL Slug（例如 quick-start）")
      return
    }
    setSaving(true)
    try {
      const payload: UpsertProductDocInput = {
        slug: form.slug.trim(),
        category: form.category.trim() || "使用说明",
        title: form.title.trim(),
        summary: form.summary.trim(),
        content_md: form.content_md,
        sort_order: Number(form.sort_order) || 100,
        is_published: form.is_published,
      }
      const saved = selectedDocId
        ? await updateAdminProductDoc(productId, selectedDocId, payload)
        : await createAdminProductDoc(productId, payload)

      setSelectedDocId(saved.id)
      await onRefresh()
      onNotify("文档已保存并刷新缓存")
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "保存文档失败")
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete() {
    if (!selectedDocId) return
    if (!window.confirm("确认删除这篇文档？此操作不可撤销。")) return
    setSaving(true)
    try {
      await deleteAdminProductDoc(productId, selectedDocId)
      const remaining = docs.filter((d) => d.id !== selectedDocId)
      if (remaining[0]) {
        selectDoc(remaining[0])
      } else {
        startNewDoc()
      }
      await onRefresh()
      onNotify("文档已删除")
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "删除文档失败")
    } finally {
      setSaving(false)
    }
  }

  async function handleUploadDocImage(file: File) {
    setSaving(true)
    try {
      const res = await uploadAdminAsset(file, "posts")
      const snippet = `\n\n![${file.name.replace(/\.[^.]+$/, "")}](${res.url})\n`
      setForm((prev) => ({
        ...prev,
        content_md: `${prev.content_md}${snippet}`,
      }))
      onNotify("图片已上传并插入到文档末尾")
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "上传图片失败")
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-5">
      {!siteEnabled && (
        <div className="rounded-[10px] border border-[#e6dfd8] bg-[#f5f0e8] px-4 py-3 text-xs text-[#6c6a64]">
          提示：当前产品尚未开启「独立官网」。你可以提前在此编写文档，开启独立官网后将立即在前台 `/docs` 生效。
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* 左侧文档列表 */}
        <div className="xl:col-span-4 rounded-[12px] border border-[#e6dfd8] bg-[#f5f0e8]/70 p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="tabular-mono text-xs text-[#6c6a64]">
              共 {docs.length} 篇文档
            </div>
            <button
              type="button"
              onClick={startNewDoc}
              className="press-btn px-3 py-1 rounded-[7px] bg-[#181715] hover:bg-[#2a2825] text-[#faf9f5] text-xs font-medium"
            >
              + 新建文档
            </button>
          </div>

          {docs.length === 0 ? (
            <div className="rounded-[8px] border border-dashed border-[#d6cdc4] bg-white/70 p-5 text-center text-xs text-[#6c6a64]">
              暂无文档，点击右上角「+ 新建文档」开始撰写使用说明或开发文档。
            </div>
          ) : (
            <div className="space-y-1.5 max-h-[520px] overflow-y-auto anq-scroll pr-1">
              {docs.map((doc) => {
                const active = doc.id === selectedDocId
                return (
                  <button
                    key={doc.id}
                    type="button"
                    onClick={() => selectDoc(doc)}
                    className={`w-full text-left p-3 rounded-[9px] border transition-colors space-y-1 ${
                      active
                        ? "bg-white border-[#cc785c]/60 shadow-xs"
                        : "bg-white/60 border-transparent hover:bg-white hover:border-[#e6dfd8]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[13px] font-medium text-[#141413] truncate">
                        {doc.title}
                      </span>
                      <span
                        className={`tabular-mono text-[10px] px-1.5 py-0.5 rounded shrink-0 ${
                          doc.is_published
                            ? "bg-[#e7f6ef] text-[#177a52]"
                            : "bg-[#efe9de] text-[#6c6a64]"
                        }`}
                      >
                        {doc.is_published ? "已发布" : "草稿"}
                      </span>
                    </div>
                    <div className="tabular-mono text-[11px] text-[#6c6a64] truncate">
                      {doc.category} · /{doc.slug} · 排序 {doc.sort_order}
                    </div>
                  </button>
                )
              })}
            </div>
          )}
        </div>

        {/* 右侧文档编辑表单 */}
        <div className="xl:col-span-8 rounded-[12px] border border-[#e6dfd8] bg-white p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#efe9de]">
            <div className="text-sm font-medium text-[#141413]">
              {selectedDocId ? "编辑文档" : "新建文档"}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {selectedDocId && siteEnabled && productSlug && form.slug && (
                <Link
                  href={`/sites/${productSlug}/docs/${form.slug}`}
                  target="_blank"
                  className="tabular-mono text-xs text-[#cc785c] hover:underline px-1.5"
                >
                  预览文档 ↗
                </Link>
              )}
              <label className="press-btn px-2.5 py-1 rounded-[7px] border border-[#e6dfd8] bg-[#f5f0e8] hover:bg-[#efe9de] text-xs text-[#141413] cursor-pointer">
                插图上传
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/avif,image/gif"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0]
                    if (f) void handleUploadDocImage(f)
                    e.target.value = ""
                  }}
                />
              </label>
              <button
                type="button"
                onClick={() => setPreviewMd((v) => !v)}
                className="px-2.5 py-1 rounded-[7px] border border-[#e6dfd8] bg-white text-xs text-[#141413]"
              >
                {previewMd ? "返回编辑" : "预览 MD"}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="space-y-1">
              <label className="block text-xs text-[#6c6a64]">文档标题</label>
              <input
                value={form.title}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, title: e.target.value }))
                }
                placeholder="例如：快速上手安装指南"
                className="w-full h-9 px-3 rounded-[8px] border border-[#e6dfd8] bg-[#faf9f5] text-sm text-[#141413]"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs text-[#6c6a64]">
                URL Slug（小写英文/数字/连字符）
              </label>
              <input
                value={form.slug}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, slug: e.target.value }))
                }
                placeholder="例如：quick-start"
                className="w-full h-9 px-3 rounded-[8px] border border-[#e6dfd8] bg-[#faf9f5] tabular-mono text-xs text-[#141413]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5 items-end">
            <div className="sm:col-span-6 space-y-1">
              <label className="block text-xs text-[#6c6a64]">
                分组分类（左侧目录自动按同名归组）
              </label>
              <input
                value={form.category}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, category: e.target.value }))
                }
                placeholder="使用说明"
                className="w-full h-9 px-3 rounded-[8px] border border-[#e6dfd8] bg-[#faf9f5] text-sm text-[#141413]"
              />
            </div>
            <div className="sm:col-span-3 space-y-1">
              <label className="block text-xs text-[#6c6a64]">
                排序权重（越小越靠前）
              </label>
              <input
                type="number"
                value={form.sort_order}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    sort_order: Number(e.target.value) || 0,
                  }))
                }
                className="w-full h-9 px-3 rounded-[8px] border border-[#e6dfd8] bg-[#faf9f5] tabular-mono text-xs text-[#141413]"
              />
            </div>
            <div className="sm:col-span-3 pb-2">
              <label className="inline-flex items-center gap-2 cursor-pointer text-xs text-[#141413]">
                <input
                  type="checkbox"
                  checked={form.is_published}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      is_published: e.target.checked,
                    }))
                  }
                  className="h-4 w-4 accent-[#cc785c]"
                />
                <span>公开发布</span>
              </label>
            </div>
          </div>

          {/* 快捷分类按钮 */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] text-[#8e8b82]">常用分类：</span>
            {DOC_CATEGORY_PRESETS.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setForm((prev) => ({ ...prev, category: cat }))}
                className={`px-2.5 py-0.5 rounded-full text-[11px] border transition-colors ${
                  form.category === cat
                    ? "bg-[#181715] text-[#faf9f5] border-[#181715]"
                    : "bg-[#faf9f5] text-[#6c6a64] border-[#e6dfd8] hover:text-[#141413]"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="space-y-1">
            <label className="block text-xs text-[#6c6a64]">
              文档摘要（可选，展示在标题下方与 SEO 描述）
            </label>
            <input
              value={form.summary}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, summary: e.target.value }))
              }
              placeholder="一句话概括本篇文档内容..."
              className="w-full h-9 px-3 rounded-[8px] border border-[#e6dfd8] bg-[#faf9f5] text-sm text-[#141413]"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs text-[#6c6a64]">
              文档正文（Markdown，使用 `##` / `###` 标题将自动生成右侧本页目录）
            </label>
            {previewMd ? (
              <div className="rounded-[10px] border border-[#e6dfd8] bg-[#faf9f5] p-6 min-h-[320px]">
                <MarkdownView
                  content={form.content_md || "暂无正文内容。"}
                />
              </div>
            ) : (
              <textarea
                rows={16}
                value={form.content_md}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, content_md: e.target.value }))
                }
                placeholder={`## 安装准备\n\n从官网下载最新版本安装包...\n\n## 常用配置\n\n...`}
                className="w-full rounded-[8px] border border-[#e6dfd8] bg-[#faf9f5] p-3.5 tabular-mono text-xs leading-relaxed text-[#141413]"
              />
            )}
          </div>

          <div className="flex items-center justify-between gap-3 pt-2 border-t border-[#efe9de]">
            <div>
              {selectedDocId && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleDelete}
                  className="text-xs text-[#a9583e] hover:underline disabled:opacity-50"
                >
                  删除该文档
                </button>
              )}
            </div>
            <button
              type="button"
              disabled={saving}
              onClick={handleSave}
              className="press-btn h-9 px-5 rounded-[8px] bg-[#cc785c] hover:bg-[#a9583e] text-white text-xs font-medium disabled:opacity-50"
            >
              {saving ? "保存中..." : selectedDocId ? "保存文档修改" : "创建文档"}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
