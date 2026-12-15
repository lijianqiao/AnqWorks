-- AnqWorks 产品隐私策略与微软商店分发渠道扩展迁移
-- 1. privacy_policy_md / privacy_policy_updated_at：按产品独立维护隐私策略 Markdown 与最后更新时间
-- 2. ms_store_url：支持上架 Microsoft Store 的产品展示微软商店安装图标并直链跳转

ALTER TABLE products
    ADD COLUMN IF NOT EXISTS privacy_policy_md         TEXT        NOT NULL DEFAULT '',
    ADD COLUMN IF NOT EXISTS privacy_policy_updated_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS ms_store_url              TEXT        NOT NULL DEFAULT '';
