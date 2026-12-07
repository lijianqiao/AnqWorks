<div align="center">
  <img src="./frontend/public/logo.svg" width="88" height="88" alt="AnqWorks Logo" />
  <h1>AnqWorks</h1>
  <p><strong>Editorial Precision Studio — 独立开发者 <a href="https://github.com/lijianqiao">@lijianqiao</a> 的个人网站、3D 交互作品集与单人内容管理平台。</strong></p>

  <p>
    <img src="https://img.shields.io/badge/前端-Next.js%2016%20%2B%20React%2019-181715?style=flat-square" alt="Next.js 16" />
    <img src="https://img.shields.io/badge/3D%20与动效-R3F%20%2B%20GSAP%20%2B%20Lenis-CC785C?style=flat-square" alt="R3F and GSAP" />
    <img src="https://img.shields.io/badge/后端-Rust%20Axum%20%2B%20sqlx-181715?style=flat-square" alt="Rust Axum" />
    <img src="https://img.shields.io/badge/数据库-Supabase%20PostgreSQL-24B47E?style=flat-square" alt="Supabase" />
    <a href="./LICENSE"><img src="https://img.shields.io/badge/开源协议-MIT-6C6A64?style=flat-square" alt="MIT License" /></a>
  </p>

  <p>
    <a href="./README.md">English</a> · <strong>简体中文</strong>
  </p>
</div>

---

## 项目简介

**AnqWorks** 是一套面向独立开发者的全栈个人网站与开源作品展示平台，前端基于 **Next.js 16 (App Router) + React Three Fiber + Motion / GSAP / Lenis**，后端采用 **Rust (Axum + sqlx)**，数据与对象存储托管在 **Supabase PostgreSQL & Storage**。

拒绝传统暗黑霓虹或千篇一律的 SaaS 卡片模板，全站采用 **Editorial Precision System** 三元克制美学——**暖奶油纸白画布（`#faf9f5`）+ 暖炭黑（`#181715`）+ 单一陶土珊瑚红（`#cc785c`）**，搭配 400 细字重刊物级衬线排版、首屏可交互 3D `Alt + Space` 机械键帽舞台，以及直连 GitHub Releases 的实时作品演示窗口。

---

## 实景预览

### 首屏与 3D「`Alt + Space` 机械键帽与悬浮指令条」舞台

64px 暖奶油毛玻璃顶栏搭配对称三项滚动跟随胶囊（`作品 · 演示 · 写作`）与 1.5px 珊瑚红阅读进度细线；右侧为呼应自研桌面启动器 **ZephBar** 基因的 3D 客制化双键装置（支持轻点或按键盘 `Alt` 键真实下压回弹、360° 拖拽、滚动微展开及展台接触投影）。

![AnqWorks 首屏与 3D Alt+Space 机械键帽舞台](./assets/preview-hero.png)

### 自研作品矩阵（`Selected Works`）

首页按 `2 + 3` 非对称网格展示从 Supabase 实时拉取的开源代表项目（**ZephBar（闪念）**、**lolPing-rust**、**cmdb-ai**、**NCM 网络配置管理**、**ITAssets 资产平台**），每张卡片配有专属 `1px` 几何微图示，点击即可切入下方交互窗口。

![5 个真实开源项目矩阵](./assets/preview-products.png)

### 悬浮软件真实 UI 双窗（`Live Inspection`）

左右严格等高的交互双窗支持在全部作品间无缝切换：既能体验 ZephBar 的 `Alt + Space` 命令条与内存对比滑块，也能实操 `cmdb-ai` 的人机协同（`HITL`）高危变更审批流，并附带一键复制 CLI 下载 / 克隆命令卡片。

![悬浮真实软件交互双窗](./assets/preview-showcase.png)

### 全宽暖炭黑工程带、刊物目录与 0ms `⌘K` 面板

页面表面遵循明暗交替节奏，顺畅切入全宽 `#181715` 暖炭黑架构代码窗，随后接续三列式刊物文章目录（年月 + 细衬线标题 + 自动阅读时长）、垂直时间轴随笔手记与 0ms 瞬开的全局 `⌘K` 指令面板。

![全宽暖炭黑工程带与文章随笔区](./assets/preview-writing.png)

![0ms 瞬开 ⌘K 快捷指令面板](./assets/preview-palette.png)

---

## 技术架构与核心特性

```text
浏览器 (Next.js 16 App Router · React 19 · Tailwind CSS v4)
   │
   ├── 服务端渲染公开页 (/ , /products/[slug] , /posts/[slug])
   │       └── 直连服务端 BACKEND_URL 拉取实时数据与 SEO Meta
   │
   └── 浏览器请求 (/api/v1/*)
           │  Next.js 同源反向代理（无感透传 HttpOnly Cookie，杜绝跨站拦截）
           ▼
Rust Axum 后端服务 (:8080 · ~20 MB Distroless 镜像)
   ├── 进程内 TTL 缓存 (PublicCache，后台写入成功后自动全量失效)
   ├── 单人 GitHub OAuth 2.0 登录 + ADMIN_GITHUB_ID 白名单 + JWT
   ├── GitHub Releases 一键同步 + Supabase Storage 上传（图片 / .glb 模型）
   └── sqlx (运行时 query_as, tls-rustls) ──▶ Supabase PostgreSQL (全表开启 RLS)
```

- **同源反代免跨域 Cookie**：通过 `frontend/next.config.ts` 将 `/api/:path*` 转发至后端，前后端对外共用单一域名，`HttpOnly` 会话 Cookie 稳定透传。
- **极简三栏单人后台（`/admin`）**：可展开/收起的暖炭黑侧栏 + 独立滚动目录与底部「随手发一条随笔」速记框 + 铺满右侧的纯白 Markdown 编辑区，支持一键同步 GitHub Releases 与上传图片 / `.glb` 模型。
- **低运维高性能**：公开只读接口接入内存 `PublicCache` TTL 缓存（命中仅约 1ms），写后自动清缓存；Supabase 全表开启行级安全策略（RLS）默认拒绝未授权访问。
- **性能与无障碍克制**：支持全键盘操作（`⌘K`、`↑`/`↓`、`Enter`、`ESC`），3D 舞台离开视口自动切为 `frameloop="never"` 休眠零 GPU 消耗；移动端（`< 1024px`）与 `prefers-reduced-motion` 自动降级为同构静态矢量图。

---

## 目录结构

```text
AnqWorks/
├── assets/                     # README 展示截图
├── backend/                    # Rust Axum + sqlx 后端与 Distroless Dockerfile
│   ├── migrations/             # PostgreSQL 建表迁移（4 张核心表 + RLS）
│   ├── src/
│   │   ├── auth/               # GitHub OAuth state 校验、JWT 签发与 AdminUser 守卫
│   │   ├── cache/              # 进程内并发安全 PublicCache TTL 缓存
│   │   ├── clients/            # GitHub Releases API 与 Supabase Storage 客户端
│   │   ├── db/                 # PgPool 与 sqlx::query_as 数据访问层
│   │   ├── handlers/           # /healthz、公开只读、OAuth 认证与后台 CRUD 路由
│   │   ├── config.rs           # fail-fast 环境变量加载与日志敏感字段脱敏
│   │   ├── validation.rs       # slug、仓库格式与文件上传白名单/体积校验
│   │   └── main.rs             # Axum 路由装配与优雅停机
│   ├── Cargo.toml
│   └── Dockerfile
├── frontend/                   # Next.js 16 + pnpm + R3F + Motion + GSAP/Lenis
│   ├── app/
│   │   ├── admin/              # /admin/login 登录页与三栏 /admin 工作台
│   │   ├── posts/[slug]/       # 独立文章/随笔阅读页（SSR + Open Graph）
│   │   ├── products/[slug]/    # 独立作品详情页与 Releases 版本日志
│   │   ├── globals.css         # Editorial Precision System v2.0 Design Tokens
│   │   ├── icon.svg            # 浏览器标签页 SVG 图标
│   │   ├── layout.tsx          # Cormorant Garamond / Noto Serif SC / Inter / JetBrains Mono
│   │   └── page.tsx            # 前台首页 Server Component
│   ├── components/
│   │   ├── admin/              # AdminWorkspace 三栏后台工作台
│   │   ├── content/            # WritingSection（刊物目录 + 时间轴 + 阅读弹窗）、MarkdownView
│   │   ├── home/               # HomeClient、ArchitectureCodeBand
│   │   ├── layout/             # TranslucentNav、CommandPalette、MonumentalFooter、BrandLogo
│   │   ├── motion/             # SplitReveal（CSS 首帧遮罩升起）
│   │   ├── sandbox/            # ProductPlayground（全项目动态双窗与快启命令行）
│   │   └── three/              # SculptureScene（3D Alt+Space 机械键帽）、StaticSculptureFallback
│   ├── lib/
│   │   ├── api.ts              # 统一 Rust 后端 API 封装与错误解析
│   │   ├── fallback-data.ts    # 构建期/离线兜底数据
│   │   ├── motion-tokens.ts    # EXPO_OUT 与 SPRING_PRECISION 动效常量
│   │   └── types.ts            # 与后端对齐的 TypeScript 数据类型
│   ├── next.config.ts
│   ├── package.json
│   └── Dockerfile
└── LICENSE                     # MIT 开源协议
```

---

## 本地快速启动

### 环境要求

- **Rust**（`stable`，已于 `rustc 1.100.0` 验证）
- **Node.js** `>= 20` 与 **pnpm**（`corepack enable`）
- **Supabase** 项目（`DATABASE_URL` 请使用支持 IPv4 与 `sqlx` 迁移的 Session Pooler `5432` 端口，并创建公开 Storage 桶）
- **GitHub OAuth App**（本地回调地址填 `http://localhost:3000/api/v1/auth/github/callback`）

### 1. 启动 Rust 后端

```bash
cd backend
cp .env.example .env
# 填入 DATABASE_URL、SUPABASE_URL、SUPABASE_SERVICE_ROLE_KEY、
# GITHUB_CLIENT_ID、GITHUB_CLIENT_SECRET、ADMIN_GITHUB_ID 与 64 位以上随机 JWT_SECRET

cargo test   # 运行鉴权、JWT、缓存与上传校验单元测试
cargo run    # 启动时自动执行 SQL 迁移，监听 0.0.0.0:8080
```

验证服务与数据库连通性：

```bash
curl "http://127.0.0.1:8080/healthz?db=1"
```

### 2. 启动 Next.js 前端

```bash
cd frontend
cp .env.example .env.local   # 默认 BACKEND_URL=http://127.0.0.1:8080
pnpm install
pnpm dev
```

访问地址：

- 前台首页：<http://localhost:3000>
- 单人管理后台：<http://localhost:3000/admin>

---

## 容器化部署

前后端均已内置生产级多阶段 `Dockerfile`（默认监听 Cloud Run 标准 `PORT=8080`）：

- **后端（`backend/Dockerfile`）**：`rust:1-slim-bookworm`（开启 LTO 与符号剥离，纯 `rustls`）→ `gcr.io/distroless/cc-debian12:nonroot` 极简无 Shell 镜像。
- **前端（`frontend/Dockerfile`）**：Node 22 + `pnpm` → `next build`（`output: "standalone"`）非 root 运行，在部署环境变量注入 `BACKEND_URL` 即可同源反代后端 API。

---

## 开源协议

[MIT](./LICENSE) © 2026 [lijianqiao](https://github.com/lijianqiao)
