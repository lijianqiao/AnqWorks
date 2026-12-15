-- AnqWorks 首页展示策展配置扩展迁移
-- 在 site_profile 新增 home_config (JSONB)，控制首页作品（含 Live Inspection）、长文与随笔的展示上限、精选列表及排序

ALTER TABLE site_profile
    ADD COLUMN IF NOT EXISTS home_config JSONB NOT NULL DEFAULT '{
      "products_limit": 5,
      "featured_product_ids": [],
      "articles_limit": 5,
      "featured_article_ids": [],
      "notes_limit": 4,
      "featured_note_ids": []
    }'::jsonb;
