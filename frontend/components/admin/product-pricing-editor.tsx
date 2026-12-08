/**
 * 单产品 4 档定价编辑器（供 /admin 作品工作区嵌入）
 *
 * 数据流说明：
 * 1. 接收当前选中产品的定价总开关、补充说明与 4 档草稿（1天体验 / 月度 / 年度 / 终生买断）；
 * 2. 界面以「元」输入价格，提交前统一安全转换为整数「分」回传父组件调用 `PUT /api/v1/admin/products/{id}/pricing`；
 * 3. 支持自由开关任意档位、设置唯一推荐方案、配置每行一条权益及按渠道覆盖外链。
 */
"use client"

import Link from "next/link"
import { useState } from "react"
import type { PricingTierKey, UpsertPricingPlanInput } from "@/lib/types"
import { centsToYuanInput, yuanInputToCents } from "@/lib/pricing"

export interface PricingPlanDraft {
  tier_key: PricingTierKey
  name: string
  priceYuan: string
  originalPriceYuan: string
  billing_label: string
  tagline: string
  featuresText: string
  is_recommended: boolean
  is_enabled: boolean
  alipayUrl: string
  wechatUrl: string
  sort_order: number
}

export function toPricingPlanDrafts(
  plans: UpsertPricingPlanInput[]
): PricingPlanDraft[] {
  return plans.map((p) => ({
    tier_key: p.tier_key,
    name: p.name,
    priceYuan: centsToYuanInput(p.price_cents),
    originalPriceYuan: centsToYuanInput(p.original_price_cents),
    billing_label: p.billing_label,
    tagline: p.tagline,
    featuresText: p.features.join("\n"),
    is_recommended: p.is_recommended,
    is_enabled: p.is_enabled,
    alipayUrl: p.checkout_urls?.alipay ?? "",
    wechatUrl: p.checkout_urls?.wechat ?? "",
    sort_order: p.sort_order,
  }))
}

export function fromPricingPlanDrafts(
  drafts: PricingPlanDraft[]
): { plans: UpsertPricingPlanInput[] } | { error: string } {
  const plans: UpsertPricingPlanInput[] = []
  for (const d of drafts) {
    const priceCents = yuanInputToCents(d.priceYuan)
    if (priceCents === null) {
      return { error: `「${d.name || d.tier_key}」的现价格式无效，请输入非负数字` }
    }
    let originalPriceCents: number | null = null
    if (d.originalPriceYuan.trim()) {
      const parsed = yuanInputToCents(d.originalPriceYuan)
      if (parsed === null) {
        return {
          error: `「${d.name || d.tier_key}」的原价格式无效，请输入非负数字或留空`,
        }
      }
      originalPriceCents = parsed
    }

    const checkoutUrls: Record<string, string> = {}
    if (d.alipayUrl.trim()) checkoutUrls.alipay = d.alipayUrl.trim()
    if (d.wechatUrl.trim()) checkoutUrls.wechat = d.wechatUrl.trim()

    plans.push({
      tier_key: d.tier_key,
      name: d.name.trim() || d.tier_key,
      price_cents: priceCents,
      original_price_cents: originalPriceCents,
      currency: "CNY",
      billing_label: d.billing_label.trim(),
      tagline: d.tagline.trim(),
      features: d.featuresText
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean),
      is_recommended: d.is_recommended,
      is_enabled: d.is_enabled,
      checkout_urls: checkoutUrls,
      sort_order: d.sort_order,
    })
  }
  return { plans }
}

interface ProductPricingEditorProps {
  productSlug: string
  pricingEnabled: boolean
  pricingNote: string
  drafts: PricingPlanDraft[]
  busy: boolean
  onToggleEnabled: (enabled: boolean) => void
  onChangeNote: (note: string) => void
  onChangeDrafts: (next: PricingPlanDraft[]) => void
  onSave: () => void
}

const TIER_BADGE: Record<PricingTierKey, string> = {
  trial_1d: "TRIAL · 1D",
  monthly: "MONTHLY",
  yearly: "YEARLY",
  lifetime: "LIFETIME",
}

export function ProductPricingEditor({
  productSlug,
  pricingEnabled,
  pricingNote,
  drafts,
  busy,
  onToggleEnabled,
  onChangeNote,
  onChangeDrafts,
  onSave,
}: ProductPricingEditorProps) {
  const [expandedLinks, setExpandedLinks] = useState<Record<string, boolean>>({})

  function patchDraft(
    tierKey: PricingTierKey,
    patch: Partial<PricingPlanDraft>
  ) {
    onChangeDrafts(
      drafts.map((d) => {
        if (d.tier_key === tierKey) {
          return { ...d, ...patch }
        }
        // 设为推荐时保持唯一推荐，视觉层次更克制
        if (patch.is_recommended === true) {
          return { ...d, is_recommended: false }
        }
        return d
      })
    )
  }

  return (
    <div className="space-y-6">
      {/* 总开关与快捷预览栏 */}
      <div className="rounded-[10px] border border-[#e6dfd8] bg-[#f5f0e8] p-4 flex flex-wrap items-center justify-between gap-4">
        <label className="flex items-center gap-2.5 text-sm font-medium text-[#141413] cursor-pointer">
          <input
            type="checkbox"
            checked={pricingEnabled}
            onChange={(e) => onToggleEnabled(e.target.checked)}
          />
          <span>开启此产品的独立定价页</span>
        </label>

        <div className="flex flex-wrap items-center gap-3">
          {productSlug && (
            <Link
              href={`/products/${productSlug}/pricing`}
              target="_blank"
              className="tabular-mono text-xs text-[#cc785c] hover:underline"
            >
              预览 /products/{productSlug}/pricing ↗
            </Link>
          )}
          <button
            type="button"
            disabled={busy}
            onClick={onSave}
            className="press-btn px-4 py-2 rounded-[8px] bg-[#cc785c] hover:bg-[#a9583e] text-white text-xs font-medium disabled:opacity-50"
          >
            保存定价配置
          </button>
        </div>
      </div>

      {/* 补充说明 */}
      <label className="block space-y-1">
        <span className="text-xs text-[#6c6a64]">
          定价页底部补充说明（可选，例如授权交付方式、设备数量或退款说明）
        </span>
        <textarea
          rows={2}
          value={pricingNote}
          onChange={(e) => onChangeNote(e.target.value)}
          placeholder="例如：付款时请备注产品名与联系邮箱，确认后 24 小时内发送授权信息；支持支付宝与微信支付。"
          className="w-full px-3 py-2 rounded-md bg-[#faf9f5] border border-[#e6dfd8] text-sm"
        />
      </label>

      {/* 4 档定价卡片网格 */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        {drafts.map((draft) => {
          const showLinks = !!expandedLinks[draft.tier_key]
          return (
            <div
              key={draft.tier_key}
              className={`rounded-[10px] border p-5 space-y-3.5 transition-colors ${
                draft.is_enabled
                  ? draft.is_recommended
                    ? "border-[#cc785c] bg-[#faf9f5]"
                    : "border-[#e6dfd8] bg-[#faf9f5]"
                  : "border-[#e6dfd8] bg-[#f5f0e8]/60 opacity-70"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[#e6dfd8]">
                <span className="tabular-mono text-[11px] font-medium text-[#6c6a64]">
                  {TIER_BADGE[draft.tier_key]}
                </span>
                <div className="flex items-center gap-4 text-xs">
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={draft.is_enabled}
                      onChange={(e) =>
                        patchDraft(draft.tier_key, {
                          is_enabled: e.target.checked,
                        })
                      }
                    />
                    <span>启用</span>
                  </label>
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={draft.is_recommended}
                      onChange={(e) =>
                        patchDraft(draft.tier_key, {
                          is_recommended: e.target.checked,
                        })
                      }
                    />
                    <span className="text-[#cc785c]">推荐高亮</span>
                  </label>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="text-[11px] text-[#6c6a64]">方案名称</span>
                  <input
                    value={draft.name}
                    onChange={(e) =>
                      patchDraft(draft.tier_key, { name: e.target.value })
                    }
                    className="w-full px-2.5 py-1.5 rounded bg-white border border-[#e6dfd8] text-sm"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-[11px] text-[#6c6a64]">计费后缀</span>
                  <input
                    value={draft.billing_label}
                    onChange={(e) =>
                      patchDraft(draft.tier_key, {
                        billing_label: e.target.value,
                      })
                    }
                    placeholder="/ 月"
                    className="w-full px-2.5 py-1.5 rounded bg-white border border-[#e6dfd8] text-xs tabular-mono"
                  />
                </label>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="text-[11px] text-[#6c6a64]">现价（元）</span>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={draft.priceYuan}
                    onChange={(e) =>
                      patchDraft(draft.tier_key, { priceYuan: e.target.value })
                    }
                    placeholder="19"
                    className="w-full px-2.5 py-1.5 rounded bg-white border border-[#e6dfd8] text-sm tabular-mono"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-[11px] text-[#6c6a64]">
                    原价划线（元，可选）
                  </span>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={draft.originalPriceYuan}
                    onChange={(e) =>
                      patchDraft(draft.tier_key, {
                        originalPriceYuan: e.target.value,
                      })
                    }
                    placeholder="留空不显示"
                    className="w-full px-2.5 py-1.5 rounded bg-white border border-[#e6dfd8] text-sm tabular-mono"
                  />
                </label>
              </div>

              <label className="block space-y-1">
                <span className="text-[11px] text-[#6c6a64]">一句话描述</span>
                <input
                  value={draft.tagline}
                  onChange={(e) =>
                    patchDraft(draft.tier_key, { tagline: e.target.value })
                  }
                  className="w-full px-2.5 py-1.5 rounded bg-white border border-[#e6dfd8] text-xs"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-[11px] text-[#6c6a64]">
                  包含权益（每行一条）
                </span>
                <textarea
                  rows={3}
                  value={draft.featuresText}
                  onChange={(e) =>
                    patchDraft(draft.tier_key, { featuresText: e.target.value })
                  }
                  className="w-full px-2.5 py-1.5 rounded bg-white border border-[#e6dfd8] text-xs leading-relaxed"
                />
              </label>

              <div className="pt-1">
                <button
                  type="button"
                  onClick={() =>
                    setExpandedLinks((prev) => ({
                      ...prev,
                      [draft.tier_key]: !prev[draft.tier_key],
                    }))
                  }
                  className="tabular-mono text-[11px] text-[#6c6a64] hover:text-[#141413]"
                >
                  {showLinks
                    ? "收起单方案支付外链覆盖 ▲"
                    : "展开单方案支付外链覆盖（可选） ▼"}
                </button>

                {showLinks && (
                  <div className="mt-2.5 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <label className="block space-y-1">
                      <span className="text-[11px] text-[#6c6a64]">
                        支付宝外链（留空用全局）
                      </span>
                      <input
                        value={draft.alipayUrl}
                        onChange={(e) =>
                          patchDraft(draft.tier_key, {
                            alipayUrl: e.target.value,
                          })
                        }
                        placeholder="https://..."
                        className="w-full px-2.5 py-1.5 rounded bg-white border border-[#e6dfd8] text-xs tabular-mono"
                      />
                    </label>
                    <label className="block space-y-1">
                      <span className="text-[11px] text-[#6c6a64]">
                        微信支付外链（留空用全局）
                      </span>
                      <input
                        value={draft.wechatUrl}
                        onChange={(e) =>
                          patchDraft(draft.tier_key, {
                            wechatUrl: e.target.value,
                          })
                        }
                        placeholder="https://..."
                        className="w-full px-2.5 py-1.5 rounded bg-white border border-[#e6dfd8] text-xs tabular-mono"
                      />
                    </label>
                  </div>
                )}
              </div>
            </div>
          )
        })}
      </div>

      <div className="flex justify-end pt-2">
        <button
          type="button"
          disabled={busy}
          onClick={onSave}
          className="press-btn px-5 py-2.5 rounded-lg bg-[#cc785c] hover:bg-[#a9583e] text-white text-sm font-medium disabled:opacity-50"
        >
          保存全部定价方案
        </button>
      </div>
    </div>
  )
}
