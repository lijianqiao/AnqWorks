-- AnqWorks 产品定价方案与收款渠道扩展迁移
-- 1. site_profile 新增 payment_methods（JSONB，默认内置支付宝与微信支付，后续可扩展新渠道）
-- 2. products 新增 pricing_enabled（是否启用定价页）与 pricing_note（交付/售后说明）
-- 3. 新增 product_pricing_plans 表，每个产品独立配置 4 档定价方案（1天体验 / 月度 / 年度 / 终生买断）

ALTER TABLE site_profile
    ADD COLUMN IF NOT EXISTS payment_methods JSONB NOT NULL DEFAULT '[
      {
        "id": "alipay",
        "name": "支付宝",
        "enabled": true,
        "qr_url": "",
        "checkout_url": "",
        "instructions": "使用支付宝扫码支付对应金额，转账时请备注产品名与您的联系邮箱。"
      },
      {
        "id": "wechat",
        "name": "微信支付",
        "enabled": true,
        "qr_url": "",
        "checkout_url": "",
        "instructions": "使用微信扫码支付对应金额，转账时请备注产品名与您的联系邮箱。"
      }
    ]'::jsonb;

ALTER TABLE products
    ADD COLUMN IF NOT EXISTS pricing_enabled BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN IF NOT EXISTS pricing_note    TEXT    NOT NULL DEFAULT '';

CREATE TABLE IF NOT EXISTS product_pricing_plans (
    id                   UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id           UUID        NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    tier_key             TEXT        NOT NULL
                         CHECK (tier_key IN ('trial_1d', 'monthly', 'yearly', 'lifetime')),
    name                 TEXT        NOT NULL,
    price_cents          INTEGER     NOT NULL DEFAULT 0 CHECK (price_cents >= 0),
    original_price_cents INTEGER     CHECK (original_price_cents IS NULL OR original_price_cents >= 0),
    currency             TEXT        NOT NULL DEFAULT 'CNY',
    billing_label        TEXT        NOT NULL DEFAULT '',
    tagline              TEXT        NOT NULL DEFAULT '',
    features             TEXT[]      NOT NULL DEFAULT '{}',
    is_recommended       BOOLEAN     NOT NULL DEFAULT false,
    is_enabled           BOOLEAN     NOT NULL DEFAULT true,
    checkout_urls        JSONB       NOT NULL DEFAULT '{}'::jsonb,
    sort_order           INTEGER     NOT NULL DEFAULT 100,
    created_at           TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at           TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (product_id, tier_key)
);

CREATE INDEX IF NOT EXISTS idx_product_pricing_plans_product_order
    ON product_pricing_plans (product_id, sort_order ASC);

-- 安全底线：开启 RLS 默认全拒绝，防止通过 Supabase PostgREST 越权直连
ALTER TABLE product_pricing_plans ENABLE ROW LEVEL SECURITY;
