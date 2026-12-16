/**
 * 产品订阅/买断收银弹窗（支持支付宝、微信支付切换及未来渠道扩展）
 *
 * 数据流说明：
 * 1. 接收当前选中的产品、定价方案与全局已启用的收款渠道列表；
 * 2. 弹窗打开期间锁定页面背景滚动并声明 `data-lenis-prevent`，避免 Lenis 抢占滚轮；
 * 3. 根据当前渠道渲染收款二维码（`qr_url`）或外链按钮（单方案覆盖优先于全局默认），
 *    并提供一键复制付款备注方便核对。
 */
"use client"

import { useEffect, useState } from "react"
import type { PaymentMethodConfig, PricingPlan, ProductDetail } from "@/lib/types"
import {
  formatPriceYuan,
  getPaymentAccentColor,
  resolvePlanCheckoutUrl,
} from "@/lib/pricing"

interface CheckoutDialogProps {
  product: ProductDetail
  plan: PricingPlan | null
  paymentMethods: PaymentMethodConfig[]
  onClose: () => void
}

export function CheckoutDialog({
  product,
  plan,
  paymentMethods,
  onClose,
}: CheckoutDialogProps) {
  const enabledChannels = paymentMethods.filter((m) => m.enabled)
  const [selectedChannelId, setSelectedChannelId] = useState<string>(
    enabledChannels[0]?.id ?? "alipay"
  )
  const [copiedMemo, setCopiedMemo] = useState(false)

  const activeChannel =
    enabledChannels.find((c) => c.id === selectedChannelId) ??
    enabledChannels[0] ??
    null

  useEffect(() => {
    if (!plan) return
    const prevBodyOverflow = document.body.style.overflow
    const prevHtmlOverflow = document.documentElement.style.overflow
    document.body.style.overflow = "hidden"
    document.documentElement.style.overflow = "hidden"

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose()
    }
    window.addEventListener("keydown", onKeyDown)
    return () => {
      document.body.style.overflow = prevBodyOverflow
      document.documentElement.style.overflow = prevHtmlOverflow
      window.removeEventListener("keydown", onKeyDown)
    }
  }, [plan, onClose])

  if (!plan) return null

  const priceText = formatPriceYuan(plan.price_cents)
  const orderMemo = `${product.slug} / ${plan.name} / ¥${priceText}`
  const checkoutUrl = activeChannel
    ? resolvePlanCheckoutUrl(plan, activeChannel)
    : ""

  async function copyMemo() {
    try {
      await navigator.clipboard.writeText(orderMemo)
      setCopiedMemo(true)
      window.setTimeout(() => setCopiedMemo(false), 1800)
    } catch {
      setCopiedMemo(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-[#141413]/55 backdrop-blur-[3px] flex items-center justify-center p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="checkout-dialog-title"
    >
      <div
        data-lenis-prevent
        className="w-full max-w-[460px] max-h-[88vh] overflow-y-auto overscroll-contain anq-scroll rounded-[14px] border border-[var(--site-line,#e6dfd8)] bg-[var(--site-bg,#faf9f5)] text-[var(--site-ink,#141413)] shadow-[0_24px_60px_rgba(0,0,0,0.35)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 顶部订单摘要 */}
        <div className="px-6 pt-6 pb-5 border-b border-[var(--site-line,#e6dfd8)] flex items-start justify-between gap-4">
          <div className="space-y-1">
            <p className="caption-upper text-[var(--site-muted,#6c6a64)]">
              CHECKOUT · {product.name}
            </p>
            <h2
              id="checkout-dialog-title"
              className="text-[22px] leading-tight text-[var(--site-ink,#141413)]"
              style={{ fontFamily: "var(--site-font-heading, var(--font-display))" }}
            >
              {plan.name}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="关闭支付弹窗"
            className="h-8 w-8 rounded-full border border-[var(--site-line,#e6dfd8)] bg-[var(--site-surface,#f5f0e8)] text-[var(--site-muted,#6c6a64)] hover:text-[var(--site-ink,#141413)] inline-flex items-center justify-center text-sm transition-colors cursor-pointer shrink-0"
          >
            ✕
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* 金额概览 */}
          <div className="rounded-[10px] bg-[var(--site-surface,#efe9de)] border border-[var(--site-line,#e6dfd8)] px-4 py-3.5 flex items-baseline justify-between gap-3">
            <span className="text-xs text-[var(--site-muted,#6c6a64)]">应付金额</span>
            <div className="flex items-baseline gap-1.5 tabular-mono">
              <span className="text-sm text-[var(--site-muted,#6c6a64)]">¥</span>
              <span className="text-2xl font-medium text-[var(--site-ink,#141413)]">
                {priceText}
              </span>
              {plan.billing_label && (
                <span className="text-xs text-[var(--site-muted,#6c6a64)]">
                  {plan.billing_label}
                </span>
              )}
            </div>
          </div>

          {/* 支付方式切换（支付宝 / 微信支付 / 后续扩展） */}
          {enabledChannels.length > 0 ? (
            <div className="space-y-4">
              <div className="space-y-2">
                <p className="caption-upper text-[var(--site-muted,#6c6a64)]">选择支付方式</p>
                <div
                  className="grid gap-2"
                  style={{
                    gridTemplateColumns: `repeat(${Math.min(enabledChannels.length, 3)}, minmax(0, 1fr))`,
                  }}
                >
                  {enabledChannels.map((ch) => {
                    const active = ch.id === activeChannel?.id
                    const dotColor = getPaymentAccentColor(ch.id)
                    return (
                      <button
                        key={ch.id}
                        type="button"
                        onClick={() => setSelectedChannelId(ch.id)}
                        className={`h-10 px-3 rounded-[8px] border text-[13.5px] font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                          active
                            ? "bg-[var(--site-ink,#181715)] text-[var(--site-bg,#faf9f5)] border-[var(--site-ink,#181715)]"
                            : "bg-[var(--site-bg,#faf9f5)] text-[var(--site-ink,#252523)] border-[var(--site-line,#e6dfd8)] hover:bg-[var(--site-surface,#f5f0e8)]"
                        }`}
                      >
                        <span
                          className="h-2 w-2 rounded-full shrink-0"
                          style={{ backgroundColor: dotColor }}
                        />
                        <span>{ch.name}</span>
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* 当前渠道收款内容 */}
              {activeChannel && (
                <div className="rounded-[12px] border border-[var(--site-line,#e6dfd8)] bg-[var(--site-surface,white)] p-5 space-y-4">
                  {activeChannel.qr_url ? (
                    <div className="flex flex-col items-center gap-3">
                      <div className="p-2.5 rounded-[10px] border border-[var(--site-line,#e6dfd8)] bg-white">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={activeChannel.qr_url}
                          alt={`${activeChannel.name}收款码`}
                          className="w-48 h-48 object-contain rounded-[6px]"
                        />
                      </div>
                      <p className="text-xs tabular-mono text-[var(--site-muted,#6c6a64)]">
                        打开{activeChannel.name}扫描二维码 · ¥{priceText}
                      </p>
                    </div>
                  ) : !checkoutUrl ? (
                    <div className="py-6 text-center space-y-2">
                      <p className="text-sm font-medium text-[var(--site-ink,#141413)]">
                        {activeChannel.name}收款码暂未配置
                      </p>
                      <p className="text-xs leading-relaxed text-[var(--site-muted,#6c6a64)]">
                        管理员可在后台「个人资料与收款」中上传{activeChannel.name}
                        收款码图片或填写支付链接。
                      </p>
                    </div>
                  ) : null}

                  {checkoutUrl && (
                    <a
                      href={checkoutUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="press-btn w-full h-10 rounded-[8px] bg-[var(--site-accent,#cc785c)] text-[var(--site-on-accent,#ffffff)] hover:brightness-95 inline-flex items-center justify-center gap-2 text-[14px] font-medium"
                    >
                      <span>前往 {activeChannel.name} 完成支付</span>
                      <span aria-hidden="true">↗</span>
                    </a>
                  )}

                  {activeChannel.instructions && (
                    <p className="text-xs leading-[1.65] text-[var(--site-muted,#6c6a64)] border-t border-[var(--site-line,#f0eae2)] pt-3">
                      {activeChannel.instructions}
                    </p>
                  )}
                </div>
              )}

              {/* 付款备注一键复制 */}
              <div className="rounded-[10px] border border-[var(--site-line,#e6dfd8)] bg-[var(--site-surface,#f5f0e8)] px-3.5 py-2.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-[11px] text-[var(--site-muted,#6c6a64)]">建议付款备注</div>
                  <div className="tabular-mono text-xs text-[var(--site-ink,#141413)] truncate">
                    {orderMemo}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={copyMemo}
                  className="shrink-0 h-7 px-2.5 rounded-[6px] border border-[var(--site-line,#d6cdc4)] bg-[var(--site-bg,#faf9f5)] text-xs text-[var(--site-ink,#141413)] cursor-pointer transition-colors"
                >
                  {copiedMemo ? "已复制" : "复制"}
                </button>
              </div>
            </div>
          ) : (
            <div className="rounded-[10px] border border-[var(--site-line,#e6dfd8)] bg-[var(--site-surface,#f5f0e8)] p-4 text-sm text-[var(--site-muted,#6c6a64)]">
              暂未启用任何收款方式，请稍后再试或直接联系开发者。
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
