/**
 * 兜底展示数据（仅在后端离线或构建期不可达时启用）
 *
 * 运行时由 Next.js Server Component 优先向 Rust Axum API 拉取 Supabase 实时数据；
 * 仅在请求超时/连接失败时回退至本文件，确保前台首屏与 `next build` 永不白屏。
 */
import type { Post, Product, ProductDetail, SiteProfile } from "./types"

export const FALLBACK_PROFILE: SiteProfile = {
  id: 1,
  display_name: "Anq",
  headline: "构建精密、低延迟的桌面效率工具与个人工程作品",
  bio_md:
    "独立开发者，主攻 Rust、Python 与现代前端工程。偏爱克制、轻快、开箱即用的原生软件体验。",
  avatar_url: "",
  status_text: "专注构建 ZephBar v0.9 与 AnqWorks",
  social_links: [
    { label: "GitHub", url: "https://github.com/anqworks" },
  ],
  updated_at: "2026-12-07T00:00:00Z",
}

export const FALLBACK_PRODUCTS: Product[] = [
  {
    id: "fallback-zephbar",
    slug: "zephbar",
    name: "ZephBar",
    summary:
      "常驻系统托盘的 Rust 极速效率栏：音频源瞬切、25 分钟番茄专注钟、本地端口巡检，常驻内存仅 18.2 MB。",
    description_md:
      "## 为什么做 ZephBar\n\nElectron 工具动辄吞掉数百 MB 内存。ZephBar 以 Rust 原生构建，0ms 响应全局快捷键。",
    status: "published",
    platforms: ["macOS", "Windows"],
    github_repo: "anqworks/zephbar",
    download_url: "https://github.com/anqworks/zephbar/releases",
    cover_url: "",
    model_url: "",
    latest_version: "v0.9.2",
    sort_order: 1,
    is_published: true,
    created_at: "2026-12-01T00:00:00Z",
    updated_at: "2026-12-07T00:00:00Z",
  },
  {
    id: "fallback-klipvault",
    slug: "klipvault",
    name: "KlipVault",
    summary:
      "本地优先的加密剪贴板与代码片段库，SQLite FTS5 毫秒级全文检索，不上传任何云端隐私。",
    description_md:
      "## 本地优先剪贴板\n\n所有剪贴记录在本地加密落盘，支持正则表达式与语言高亮过滤。",
    status: "beta",
    platforms: ["Windows", "macOS"],
    github_repo: "anqworks/klipvault",
    download_url: "https://github.com/anqworks/klipvault/releases",
    cover_url: "",
    model_url: "",
    latest_version: "v0.4.0",
    sort_order: 2,
    is_published: true,
    created_at: "2026-12-01T00:00:00Z",
    updated_at: "2026-12-07T00:00:00Z",
  },
  {
    id: "fallback-pulsegrid",
    slug: "pulsegrid",
    name: "PulseGrid",
    summary:
      "面向独立开发者的极简接口拨测与服务健康面板，单二进制零依赖，秒级定位异常延迟。",
    description_md:
      "## 轻量化服务监控\n\n无繁杂配置，一条命令即可起飞。",
    status: "wip",
    platforms: ["Linux", "macOS", "Windows"],
    github_repo: "anqworks/pulsegrid",
    download_url: "https://github.com/anqworks/pulsegrid/releases",
    cover_url: "",
    model_url: "",
    latest_version: "v0.1.0",
    sort_order: 3,
    is_published: true,
    created_at: "2026-12-01T00:00:00Z",
    updated_at: "2026-12-07T00:00:00Z",
  },
]

export const FALLBACK_POSTS: Post[] = [
  {
    id: "fallback-post-1",
    slug: "rust-axum-supabase-backend",
    title: "为什么个人作品站也要用 Rust Axum + PostgreSQL",
    kind: "article",
    summary:
      "复盘 AnqWorks 的全栈架构取舍：如何用单一 Distroless 镜像、内存 TTL 缓存与 GitHub OAuth 白名单做到极低维护成本。",
    content_md:
      "## 简单架构的长期红利\n\n独立开发者最宝贵的资源不是服务器算力，而是注意力。选择 Rust + Axum 编译为单二进制文件后，运行内存长期稳在 15MB 以内，冷启动只需几十毫秒。",
    tags: ["Rust", "Architecture", "Cloud Run"],
    is_published: true,
    is_pinned: true,
    published_at: "2026-12-06T08:00:00Z",
    created_at: "2026-12-06T08:00:00Z",
    updated_at: "2026-12-06T08:00:00Z",
  },
  {
    id: "fallback-post-2",
    slug: "light-precision-studio-design",
    title: "Light Precision Studio：拒绝模板味的前端视觉笔记",
    kind: "article",
    summary:
      "如何用陶瓷灰白、深森林绿、信号橘红和亮黄高能标签建立克制的精密硬件秩序。",
    content_md:
      "## 克制比堆料更难\n\n真正的质感来自比例、留白、字体光学字距与 0ms 高频交互反馈，而不是全屏渐变与卡片圆角堆砌。",
    tags: ["Design", "Motion", "Next.js"],
    is_published: true,
    is_pinned: false,
    published_at: "2026-12-04T08:00:00Z",
    created_at: "2026-12-04T08:00:00Z",
    updated_at: "2026-12-04T08:00:00Z",
  },
  {
    id: "fallback-note-1",
    slug: "note-zephbar-memory",
    title: "ZephBar 内存优化到 18.2 MB",
    kind: "note",
    summary: "替换掉冗余 JSON 反序列化缓存后，托盘常驻内存从 31 MB 压到了 18.2 MB。",
    content_md:
      "替换掉冗余 JSON 反序列化缓存后，托盘常驻内存从 31 MB 压到了 18.2 MB，冷启动几乎无感。",
    tags: ["ZephBar", "Rust"],
    is_published: true,
    is_pinned: false,
    published_at: "2026-12-07T02:00:00Z",
    created_at: "2026-12-07T02:00:00Z",
    updated_at: "2026-12-07T02:00:00Z",
  },
]

export function getFallbackProductDetail(slug: string): ProductDetail | null {
  const found = FALLBACK_PRODUCTS.find((p) => p.slug === slug)
  if (!found) return null
  return {
    ...found,
    releases: [
      {
        id: "fallback-rel-1",
        product_id: found.id,
        version: found.latest_version || "v0.1.0",
        release_date: "2026-12-07T00:00:00Z",
        changelog_md: "- 首个公开预览版本，直链 GitHub Releases 分发。",
        release_url: found.download_url,
        created_at: "2026-12-07T00:00:00Z",
      },
    ],
  }
}
