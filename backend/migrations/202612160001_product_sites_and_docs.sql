-- AnqWorks 多产品独立子域名官网与文档中心扩展迁移
-- 1. products 新增 site_enabled（是否启用 <slug>.anqworks.cc 独立官网）与 site_config（JSONB 官网配置）
-- 2. 新增 product_docs 表，支持按产品维护单层分组分类文档（使用说明 / 开发文档 / 快速上手等）
-- 3. 开启 RLS 默认全拒绝，防止通过 Supabase PostgREST 匿名越权直连

ALTER TABLE products
    ADD COLUMN IF NOT EXISTS site_enabled BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN IF NOT EXISTS site_config  JSONB   NOT NULL DEFAULT '{}'::jsonb;

CREATE TABLE IF NOT EXISTS product_docs (
    id           UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id   UUID        NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    slug         TEXT        NOT NULL,
    category     TEXT        NOT NULL DEFAULT '使用说明',
    title        TEXT        NOT NULL,
    summary      TEXT        NOT NULL DEFAULT '',
    content_md   TEXT        NOT NULL DEFAULT '',
    sort_order   INTEGER     NOT NULL DEFAULT 100,
    is_published BOOLEAN     NOT NULL DEFAULT false,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (product_id, slug)
);

CREATE INDEX IF NOT EXISTS idx_product_docs_product_order
    ON product_docs (product_id, sort_order ASC, created_at ASC);

CREATE INDEX IF NOT EXISTS idx_product_docs_public_lookup
    ON product_docs (product_id, sort_order ASC, created_at ASC)
    WHERE is_published = true;

-- 安全底线：开启 RLS 默认全拒绝，仅允许受控 Rust 后端经服务连接访问
ALTER TABLE product_docs ENABLE ROW LEVEL SECURITY;
