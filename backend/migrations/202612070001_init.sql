-- AnqWorks 初始化数据库表结构（Supabase PostgreSQL + sqlx 自动迁移）
-- 包含：site_profile、products、releases、posts 四张核心表、局部查询索引及 RLS 默认拒绝安全策略

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. 站点与个人资料（全局固定单行 id = 1）
CREATE TABLE IF NOT EXISTS site_profile (
    id           SMALLINT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
    display_name TEXT        NOT NULL DEFAULT 'Anq',
    headline     TEXT        NOT NULL DEFAULT '精密桌面工具与个人作品集。',
    bio_md       TEXT        NOT NULL DEFAULT '',
    avatar_url   TEXT        NOT NULL DEFAULT '',
    status_text  TEXT        NOT NULL DEFAULT 'INDEPENDENT STUDIO',
    social_links JSONB       NOT NULL DEFAULT '[]'::jsonb,
    updated_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO site_profile (id) VALUES (1) ON CONFLICT (id) DO NOTHING;

-- 2. 自研产品表
CREATE TABLE IF NOT EXISTS products (
    id             UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    slug           TEXT        NOT NULL UNIQUE,
    name           TEXT        NOT NULL,
    summary        TEXT        NOT NULL DEFAULT '',
    description_md TEXT        NOT NULL DEFAULT '',
    status         TEXT        NOT NULL DEFAULT 'wip'
                   CHECK (status IN ('published', 'beta', 'wip')),
    platforms      TEXT[]      NOT NULL DEFAULT '{}',
    github_repo    TEXT        NOT NULL DEFAULT '',
    download_url   TEXT        NOT NULL DEFAULT '',
    cover_url      TEXT        NOT NULL DEFAULT '',
    model_url      TEXT        NOT NULL DEFAULT '',
    latest_version TEXT        NOT NULL DEFAULT '',
    sort_order     INTEGER     NOT NULL DEFAULT 100,
    is_published   BOOLEAN     NOT NULL DEFAULT false,
    created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_products_public_order
    ON products (sort_order ASC, created_at DESC)
    WHERE is_published = true;

-- 3. 产品版本更新日志表（支持手动维护与 GitHub Releases 幂等同步）
CREATE TABLE IF NOT EXISTS releases (
    id           UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id   UUID        NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    version      TEXT        NOT NULL,
    release_date DATE        NOT NULL DEFAULT CURRENT_DATE,
    changelog_md TEXT        NOT NULL DEFAULT '',
    release_url  TEXT        NOT NULL DEFAULT '',
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (product_id, version)
);

CREATE INDEX IF NOT EXISTS idx_releases_product_date
    ON releases (product_id, release_date DESC, created_at DESC);

-- 4. 文章与动态随笔表
CREATE TABLE IF NOT EXISTS posts (
    id           UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    slug         TEXT        NOT NULL UNIQUE,
    title        TEXT        NOT NULL,
    kind         TEXT        NOT NULL CHECK (kind IN ('article', 'note')),
    summary      TEXT        NOT NULL DEFAULT '',
    content_md   TEXT        NOT NULL DEFAULT '',
    tags         TEXT[]      NOT NULL DEFAULT '{}',
    is_published BOOLEAN     NOT NULL DEFAULT false,
    is_pinned    BOOLEAN     NOT NULL DEFAULT false,
    published_at TIMESTAMPTZ,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_posts_public_list
    ON posts (kind, is_pinned DESC, published_at DESC NULLS LAST)
    WHERE is_published = true;

CREATE INDEX IF NOT EXISTS idx_posts_tags_gin
    ON posts USING GIN (tags);

-- 安全底线：对所有公开 schema 下的表开启 RLS 且不授予 anon/authenticated 策略，
-- 彻底封死通过 Supabase PostgREST 越权直连，仅允许服务端后端账号访问。
ALTER TABLE site_profile ENABLE ROW LEVEL SECURITY;
ALTER TABLE products     ENABLE ROW LEVEL SECURITY;
ALTER TABLE releases     ENABLE ROW LEVEL SECURITY;
ALTER TABLE posts        ENABLE ROW LEVEL SECURITY;
