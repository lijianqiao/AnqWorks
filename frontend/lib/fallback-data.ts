/**
 * 兜底展示数据（仅在后端离线或构建期不可达时启用，与 lijianqiao 真实 5 个 GitHub 仓库保持一致）
 */
import type { Post, Product, ProductDetail, SiteProfile } from "./types"
import { DEFAULT_PAYMENT_METHODS } from "./pricing"
import { DEFAULT_HOME_CONFIG } from "./home-config"
import { DEFAULT_PRODUCT_SITE_CONFIG } from "./product-site"

export const FALLBACK_PROFILE: SiteProfile = {
  id: 1,
  display_name: "lijianqiao",
  headline:
    "主攻 Rust 原生桌面工具与 Python 网络自动化工程。在这里安放我写过的开源作品、技术折腾与随手记下的生活片段。",
  bio_md:
    "独立开发者，一个不成功，但单纯有趣的人。主攻 Rust 原生桌面效率工具、Python FastAPI / Django 全栈与企业级网络自动化。",
  avatar_url: "",
  status_text: "lijianqiao · 独立开发者",
  social_links: [
    { label: "GitHub", url: "https://github.com/lijianqiao" },
  ],
  payment_methods: DEFAULT_PAYMENT_METHODS,
  home_config: DEFAULT_HOME_CONFIG,
  updated_at: "2026-12-07T00:00:00Z",
}

export const FALLBACK_PRODUCTS: Product[] = [
  {
    id: "fallback-zephbar",
    slug: "zephbar",
    name: "ZephBar（闪念）",
    summary:
      "纯原生 Rust + Win32 / Direct2D 构建的 Windows 液态玻璃效率启动器：单文件约 2.5 MB，静默内存 ≤ 17 MB，支持全盘 300 万文件秒搜、截图 OCR 翻译、隐私剪贴板与闪念速记。",
    description_md:
      "## 简介\n\n基于 Rust + Win32 / DirectComposition / Direct2D 原生构建，无 Electron、无 WebView2。",
    status: "published",
    platforms: ["Windows 10/11 x64", "Rust + Win32"],
    github_repo: "lijianqiao/ZephBar",
    download_url: "https://github.com/lijianqiao/ZephBar/releases/latest",
    cover_url: "",
    model_url: "",
    latest_version: "v0.2.4",
    pricing_enabled: false,
    pricing_note: "",
    privacy_policy_md: "",
    privacy_policy_updated_at: null,
    ms_store_url: "",
    site_enabled: false,
    site_config: DEFAULT_PRODUCT_SITE_CONFIG,
    sort_order: 10,
    is_published: true,
    created_at: "2026-12-04T00:00:00Z",
    updated_at: "2026-12-07T00:00:00Z",
  },
  {
    id: "fallback-lolping",
    slug: "lolping-rust",
    name: "lolPing-rust",
    summary:
      "常驻桌面的英雄联盟开黑小工具（Rust 重写版）：按住 Alt 任意位置发信号、Ctrl 放表情，队友同屏同步看到，支持按住 V 语音说话、聊天框与投票；局域网直连、跨网加密中继。",
    description_md:
      "## 简介\n\n零服务器零账号的 Rust 桌面开黑小工具，支持中英双语与 GitHub/Gitee 双通道更新。",
    status: "published",
    platforms: ["Windows", "macOS (实验版)", "Rust"],
    github_repo: "lijianqiao/lolPing-rust",
    download_url: "https://github.com/lijianqiao/lolPing-rust/releases/latest",
    cover_url: "",
    model_url: "",
    latest_version: "v3.3.2",
    pricing_enabled: false,
    pricing_note: "",
    privacy_policy_md: "",
    privacy_policy_updated_at: null,
    ms_store_url: "",
    site_enabled: false,
    site_config: DEFAULT_PRODUCT_SITE_CONFIG,
    sort_order: 20,
    is_published: true,
    created_at: "2026-11-11T00:00:00Z",
    updated_at: "2026-12-07T00:00:00Z",
  },
  {
    id: "fallback-cmdb-ai",
    slug: "cmdb-ai",
    name: "cmdb-ai",
    summary:
      "基于 FastAPI + React 19 的企业级全栈 AI 网络运维助手与 RBAC 管理平台：自然语言查资产拓扑、探设备健康、Netmiko 多厂商命令执行与人机协同（HITL）变更审批流。",
    description_md:
      "## 简介\n\nFastAPI + React 19 + PostgreSQL pgvector 企业级 AI 运维助手平台。",
    status: "published",
    platforms: ["FastAPI", "React 19", "Docker"],
    github_repo: "lijianqiao/cmdb-ai",
    download_url: "https://github.com/lijianqiao/cmdb-ai",
    cover_url: "",
    model_url: "",
    latest_version: "Open Source",
    pricing_enabled: false,
    pricing_note: "",
    privacy_policy_md: "",
    privacy_policy_updated_at: null,
    ms_store_url: "",
    site_enabled: false,
    site_config: DEFAULT_PRODUCT_SITE_CONFIG,
    sort_order: 30,
    is_published: true,
    created_at: "2026-12-01T00:00:00Z",
    updated_at: "2026-12-07T00:00:00Z",
  },
  {
    id: "fallback-ncm",
    slug: "ncm",
    name: "NCM 网络配置管理",
    summary:
      "基于 Vue 3 + FastAPI + Scrapli/Nornir 构建的企业级网络配置管理平台：多厂商配置自动备份与差异对比、Jinja2 模板批量下发、SNMP/SSH 资产发现与 LLDP 物理拓扑可视化。",
    description_md:
      "## 简介\n\n专注企业级网络自动化与配置生命周期管理，支持 H3C、Huawei、Cisco。",
    status: "published",
    platforms: ["FastAPI", "Vue 3", "Scrapli / Nornir"],
    github_repo: "lijianqiao/ncm",
    download_url: "https://github.com/lijianqiao/ncm",
    cover_url: "",
    model_url: "",
    latest_version: "Open Source",
    pricing_enabled: false,
    pricing_note: "",
    privacy_policy_md: "",
    privacy_policy_updated_at: null,
    ms_store_url: "",
    site_enabled: false,
    site_config: DEFAULT_PRODUCT_SITE_CONFIG,
    sort_order: 40,
    is_published: true,
    created_at: "2026-12-01T00:00:00Z",
    updated_at: "2026-12-07T00:00:00Z",
  },
  {
    id: "fallback-itassets",
    slug: "itassets",
    name: "ITAssets 资产平台",
    summary:
      "基于 Django + MySQL + SimpleUI 开发的企业 IT 资产全生命周期管理 Web 平台：资产台账、维修工单追踪、部门供应商管理、二维码自动生成、统计图表与操作审计日志。",
    description_md:
      "## 简介\n\n轻量实用的 Django 企业 IT 资产与维修管理平台（15+ Stars）。",
    status: "published",
    platforms: ["Python", "Django", "MySQL"],
    github_repo: "lijianqiao/ITAssets",
    download_url: "https://github.com/lijianqiao/ITAssets",
    cover_url: "",
    model_url: "",
    latest_version: "15 ★",
    pricing_enabled: false,
    pricing_note: "",
    privacy_policy_md: "",
    privacy_policy_updated_at: null,
    ms_store_url: "",
    site_enabled: false,
    site_config: DEFAULT_PRODUCT_SITE_CONFIG,
    sort_order: 50,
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
        release_date: "2026-12-04",
        changelog_md: "- 发行版与源码均托管于 GitHub。",
        release_url: found.download_url,
        created_at: "2026-12-04T00:00:00Z",
      },
    ],
    pricing_plans: [],
  }
}
