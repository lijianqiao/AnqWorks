/**
 * 产品定价方案与支付渠道工具模块
 *
 * 数据流说明：
 * 1. 定义 4 档标准方案（1天体验 / 月度订阅 / 年度订阅 / 终生买断）的默认元数据与排序；
 * 2. 提供「分 <-> 元」无精度漂移转换与格式化函数，供前台展示与后台编辑表单共用；
 * 3. 定义默认支付渠道（支付宝 / 微信支付）与按方案覆盖的外链解析逻辑，方便后续扩展新渠道。
 */
import type {
  PaymentMethodConfig,
  PricingPlan,
  PricingTierKey,
  UpsertPricingPlanInput,
} from "./types"

export const DEFAULT_PAYMENT_METHODS: PaymentMethodConfig[] = [
  {
    id: "alipay",
    name: "支付宝",
    enabled: true,
    qr_url: "",
    checkout_url: "",
    instructions: "使用支付宝扫码支付对应金额，转账时请备注产品名与您的联系邮箱。",
  },
  {
    id: "wechat",
    name: "微信支付",
    enabled: true,
    qr_url: "",
    checkout_url: "",
    instructions: "使用微信扫码支付对应金额，转账时请备注产品名与您的联系邮箱。",
  },
]

export interface PricingTierMeta {
  tier_key: PricingTierKey
  defaultName: string
  defaultBillingLabel: string
  defaultTagline: string
  defaultPriceCents: number
  defaultFeatures: string[]
  defaultRecommended: boolean
  sortOrder: number
}

export const PRICING_TIER_TEMPLATES: PricingTierMeta[] = [
  {
    tier_key: "trial_1d",
    defaultName: "1 天体验",
    defaultBillingLabel: "/ 24 小时",
    defaultTagline: "完整体验全部进阶功能，适合先试后买",
    defaultPriceCents: 100,
    defaultFeatures: [
      "24 小时完整解锁全部高级功能",
      "无功能阉割，支持真实工作流体验",
      "到期自动结束，无自动续费扣款",
    ],
    defaultRecommended: false,
    sortOrder: 10,
  },
  {
    tier_key: "monthly",
    defaultName: "月度订阅",
    defaultBillingLabel: "/ 月",
    defaultTagline: "按月灵活使用，随时按需续订",
    defaultPriceCents: 1900,
    defaultFeatures: [
      "解锁该产品当月全部功能与更新",
      "支持常用设备间同步使用授权",
      "优先响应问题反馈与 Bug 修复",
    ],
    defaultRecommended: false,
    sortOrder: 20,
  },
  {
    tier_key: "yearly",
    defaultName: "年度订阅",
    defaultBillingLabel: "/ 年",
    defaultTagline: "长期主力使用更划算，涵盖全年版本迭代",
    defaultPriceCents: 16800,
    defaultFeatures: [
      "全年 12 个月全功能与所有新版本更新",
      "相比月付立省年度费用",
      "优先体验新特性与专属技术支持",
    ],
    defaultRecommended: true,
    sortOrder: 30,
  },
  {
    tier_key: "lifetime",
    defaultName: "终生买断",
    defaultBillingLabel: "一次性买断",
    defaultTagline: "一次付费永久授权，告别周期性订阅焦虑",
    defaultPriceCents: 39900,
    defaultFeatures: [
      "永久有效个人授权，无需再次续费",
      "包含后续常规功能迭代与维护更新",
      "独立开发者直接响应与优先需求排期",
    ],
    defaultRecommended: false,
    sortOrder: 40,
  },
]

/** 将分格式化为干净的元字符串（如 1900 -> "19"，990 -> "9.9"，1999 -> "19.99"） */
export function formatPriceYuan(cents: number): string {
  const safe = Math.max(0, Math.round(cents))
  if (safe % 100 === 0) {
    return String(safe / 100)
  }
  const fixed = (safe / 100).toFixed(2)
  return fixed.endsWith("0") ? fixed.slice(0, -1) : fixed
}

/** 按币种输出带货币符号的展示价格（如 "¥9" / "$5"） */
export function formatPlanDisplayPrice(
  cents: number,
  currency = "CNY"
): string {
  const code = currency.trim().toUpperCase()
  const symbol = code === "USD" ? "$" : code === "EUR" ? "€" : "¥"
  return `${symbol}${formatPriceYuan(cents)}`
}

/** 将「分」转为输入框默认文本 */
export function centsToYuanInput(cents: number | null | undefined): string {
  if (cents === null || cents === undefined) return ""
  return formatPriceYuan(cents)
}

/** 将用户输入的人民币元文本安全转为整数「分」 */
export function yuanInputToCents(raw: string): number | null {
  const trimmed = raw.trim()
  if (!trimmed) return null
  const num = Number(trimmed)
  if (!Number.isFinite(num) || num < 0) return null
  return Math.round(num * 100)
}

/** 补齐 4 档可编辑模板，确保后台始终能直接勾选启用/关闭任意档位 */
export function mergePlansWithTemplates(
  existing: PricingPlan[]
): UpsertPricingPlanInput[] {
  const byKey = new Map<PricingTierKey, PricingPlan>()
  for (const plan of existing) {
    byKey.set(plan.tier_key, plan)
  }

  return PRICING_TIER_TEMPLATES.map((tpl) => {
    const found = byKey.get(tpl.tier_key)
    if (found) {
      return {
        tier_key: found.tier_key,
        name: found.name,
        price_cents: found.price_cents,
        original_price_cents: found.original_price_cents,
        currency: found.currency || "CNY",
        billing_label: found.billing_label || tpl.defaultBillingLabel,
        tagline: found.tagline,
        features: found.features,
        is_recommended: found.is_recommended,
        is_enabled: found.is_enabled,
        checkout_urls: found.checkout_urls || {},
        sort_order: found.sort_order ?? tpl.sortOrder,
      }
    }
    return {
      tier_key: tpl.tier_key,
      name: tpl.defaultName,
      price_cents: tpl.defaultPriceCents,
      original_price_cents: null,
      currency: "CNY",
      billing_label: tpl.defaultBillingLabel,
      tagline: tpl.defaultTagline,
      features: [...tpl.defaultFeatures],
      is_recommended: tpl.defaultRecommended,
      is_enabled: true,
      checkout_urls: {},
      sort_order: tpl.sortOrder,
    }
  })
}

/** 补齐全局支付渠道默认值（若后端返回为空，默认提供支付宝与微信支付） */
export function normalizePaymentMethods(
  methods: PaymentMethodConfig[] | undefined | null
): PaymentMethodConfig[] {
  if (!methods || methods.length === 0) {
    return DEFAULT_PAYMENT_METHODS.map((item) => ({ ...item }))
  }
  return methods
}

/** 解析当前方案在指定支付渠道下的外部支付链接（单方案覆盖 > 全局渠道默认） */
export function resolvePlanCheckoutUrl(
  plan: Pick<PricingPlan, "checkout_urls">,
  channel: PaymentMethodConfig
): string {
  const perPlan = plan.checkout_urls?.[channel.id]?.trim()
  if (perPlan) return perPlan
  return channel.checkout_url.trim()
}

/** 获取渠道视觉识别色点（支付宝蓝 / 微信绿 / 其余渠道暖陶土色） */
export function getPaymentAccentColor(channelId: string): string {
  switch (channelId) {
    case "alipay":
      return "#1677ff"
    case "wechat":
      return "#07c160"
    default:
      return "#cc785c"
  }
}
