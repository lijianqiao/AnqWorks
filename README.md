<div align="center">
  <img src="./frontend/public/logo.svg" width="88" height="88" alt="AnqWorks Logo" />
  <h1>AnqWorks</h1>
  <p><strong>Editorial Precision Studio — Personal website, interactive 3D software showcase, and single-admin CMS by <a href="https://github.com/lijianqiao">@lijianqiao</a>.</strong></p>

  <p>
    <img src="https://img.shields.io/badge/Frontend-Next.js%2016%20%2B%20React%2019-181715?style=flat-square" alt="Next.js 16" />
    <img src="https://img.shields.io/badge/3D%20%26%20Motion-R3F%20%2B%20GSAP%20%2B%20Lenis-CC785C?style=flat-square" alt="R3F and GSAP" />
    <img src="https://img.shields.io/badge/Backend-Rust%20Axum%20%2B%20sqlx-181715?style=flat-square" alt="Rust Axum" />
    <img src="https://img.shields.io/badge/Database-Supabase%20PostgreSQL-24B47E?style=flat-square" alt="Supabase" />
    <a href="./LICENSE"><img src="https://img.shields.io/badge/License-MIT-6C6A64?style=flat-square" alt="MIT License" /></a>
  </p>

  <p>
    <strong>English</strong> · <a href="./README_zh.md">简体中文</a>
  </p>
</div>

---

## Overview

**AnqWorks** is a full-stack personal site and open-source product showcase built with **Next.js 16 (App Router)**, **React Three Fiber**, and **Rust (Axum + sqlx)** backed by **Supabase PostgreSQL & Storage**.

Instead of dark neon SaaS templates or generic card grids, AnqWorks adopts an **Editorial Precision System** — pairing a warm cream paper canvas (`#faf9f5`), warm charcoal blocks (`#181715`), and a single terracotta coral accent (`#cc785c`) with 400-weight editorial serif display typography, an interactive 3D `Alt + Space` mechanical keycap stage, and live software sandboxes wired directly to GitHub Releases.

---

## Visual Tour

### Hero & Interactive 3D `Alt + Space` Stage

A 64px frosted-cream top bar with a 3-item scroll-following capsule (`作品 · 演示 · 写作`) and a 1.5px reading progress hairline frames the editorial serif headline alongside an interactive **React Three Fiber** `Alt + Space` mechanical macro-pad & floating command island (supports click/press bounce, real `Alt` key sync, orbit drag, scroll choreography, and `ContactShadows`).

![AnqWorks Hero and 3D Alt+Space Stage](./assets/preview-hero.png)

### Open-Source Portfolio Grid (`Selected Works`)

Each card pairs a custom 1px geometric motif with real repository metadata synced from Supabase (`ZephBar`, `lolPing-rust`, `cmdb-ai`, `NCM`, and `ITAssets`), linking directly to GitHub, detail pages, and the interactive showcase below.

![Selected Works 5-Project Grid](./assets/preview-products.png)

### Live Dual-Window Software Showcase (`Live Inspection`)

Equal-height interactive windows switch dynamically across all 5 projects — from ZephBar's `Alt + Space` command bar (`file` / `ocr` / `clip` / `n`) and memory comparison slider to `cmdb-ai`'s Human-in-the-Loop (`HITL`) approval workflow and one-click CLI quick-start commands.

![Live Inspection Dual Windows](./assets/preview-showcase.png)

### Full-Bleed Dark Engineering Band, Magazine Index & 0ms `⌘K` Palette

Surface pacing alternates cleanly from warm soft cream into a full-bleed `#181715` charcoal engineering band with tabbed code views, followed by a 3-column magazine article index, a vertical timeline logbook, and an instant 0ms `⌘K` command palette.

![Engineering Band and Writing Index](./assets/preview-writing.png)

![0ms Command Palette](./assets/preview-palette.png)

---

## Architecture & Highlights

```text
Browser (Next.js 16 App Router · React 19 · Tailwind CSS v4)
   │
   ├── SSR Public Pages (/ , /products/[slug] , /posts/[slug])
   │       └── Direct fetch to BACKEND_URL
   │
   └── Browser Requests (/api/v1/*)
           │  Same-origin Next.js rewrite proxy (HttpOnly Cookie passthrough)
           ▼
Rust Axum API (:8080 · ~20 MB Distroless container)
   ├── In-Memory TTL Cache (PublicCache, auto-invalidated on admin writes)
   ├── Single-Admin Auth (GitHub OAuth 2.0 + ADMIN_GITHUB_ID whitelist + JWT)
   ├── GitHub Releases Sync + Supabase Storage Upload (covers / posts / .glb)
   └── sqlx (runtime query_as, tls-rustls) ──▶ Supabase PostgreSQL (RLS enabled)
```

- **Same-Origin Cookie Security**: `frontend/next.config.ts` proxies `/api/:path*` to `BACKEND_URL`, keeping `HttpOnly` admin session cookies first-party without cross-site CORS headaches.
- **Single-Admin CMS (`/admin`)**: Three-pane workspace (collapsible dark charcoal sidebar, independently scrolling directory + quick-note composer, full-width pure-white Markdown editor) with one-click GitHub Releases sync and Supabase Storage uploads (≤ 5 MB images, ≤ 3 MB `.glb`).
- **Low-Maintenance Caching & RLS**: Public read endpoints hit an in-memory `PublicCache` TTL layer (~1 ms cached latency) invalidated automatically after any admin mutation; all PostgreSQL tables enable Row-Level Security (`RLS`) default-deny.
- **Accessible & Motion-Respectful**: Full keyboard navigation (`⌘K`, `↑`/`↓`, `Enter`, `Escape`), off-screen WebGL `frameloop="never"` hibernation, and clean static vector degradation below `1024px` or under `prefers-reduced-motion: reduce`.

---

## Repository Structure

```text
AnqWorks/
├── assets/                     # Preview screenshots referenced in README
├── backend/                    # Rust Axum + sqlx API server & Distroless Dockerfile
│   ├── migrations/             # SQLx PostgreSQL migrations (4 core tables + RLS)
│   ├── src/
│   │   ├── auth/               # GitHub OAuth state, JWT signing, AdminUser guard
│   │   ├── cache/              # Thread-safe in-memory TTL PublicCache
│   │   ├── clients/            # GitHub Releases API & Supabase Storage clients
│   │   ├── db/                 # PgPool & runtime sqlx::query_as repositories
│   │   ├── handlers/           # /healthz, public, auth, and admin CRUD endpoints
│   │   ├── config.rs           # Fail-fast env loader with redacted debug output
│   │   ├── validation.rs       # Slug, repo, and upload MIME/size validators
│   │   └── main.rs             # Axum router wiring & graceful shutdown
│   ├── Cargo.toml
│   └── Dockerfile
├── frontend/                   # Next.js 16 + pnpm + R3F + Motion + GSAP/Lenis
│   ├── app/
│   │   ├── admin/              # /admin/login & 3-pane /admin CMS workspace
│   │   ├── posts/[slug]/       # Dynamic SSR article/note reading page + OG metadata
│   │   ├── products/[slug]/    # Dynamic SSR product detail & releases changelog
│   │   ├── globals.css         # Editorial Precision System v2.0 tokens
│   │   ├── icon.svg            # Tab favicon
│   │   ├── layout.tsx          # Cormorant Garamond, Noto Serif SC, Inter, JetBrains Mono
│   │   └── page.tsx            # Server Component fetching live profile/products/posts
│   ├── components/
│   │   ├── admin/              # AdminWorkspace
│   │   ├── content/            # WritingSection, MarkdownView
│   │   ├── home/               # HomeClient, ArchitectureCodeBand
│   │   ├── layout/             # TranslucentNav, CommandPalette, MonumentalFooter, BrandLogo
│   │   ├── motion/             # SplitReveal
│   │   ├── sandbox/            # ProductPlayground (per-project interactive dual windows)
│   │   └── three/              # SculptureScene (R3F Alt+Space pad), StaticSculptureFallback
│   ├── lib/
│   │   ├── api.ts              # Centralized Axum API client with uniform error handling
│   │   ├── fallback-data.ts    # Offline / build-time fallback data
│   │   ├── motion-tokens.ts    # EXPO_OUT & SPRING_PRECISION constants
│   │   └── types.ts            # Shared TypeScript interfaces matching Rust models
│   ├── next.config.ts
│   ├── package.json
│   └── Dockerfile
└── LICENSE                     # MIT License
```

---

## Quick Start (Local Development)

### Prerequisites

- **Rust** (`stable`, tested on `rustc 1.100.0`)
- **Node.js** `>= 20` & **pnpm** (`corepack enable`)
- A **Supabase** PostgreSQL database (use Session Pooler port `5432` for IPv4 + `sqlx` migrations) and a public Storage bucket
- A **GitHub OAuth App** (set callback URL to `http://localhost:3000/api/v1/auth/github/callback`)

### 1. Start the Rust Backend

```bash
cd backend
cp .env.example .env
# Fill in DATABASE_URL, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY,
# GITHUB_CLIENT_ID, GITHUB_CLIENT_SECRET, ADMIN_GITHUB_ID, and a 64+ char JWT_SECRET

cargo test   # Run unit tests (auth, JWT, cache, validation)
cargo run    # Automatically runs migrations and listens on 0.0.0.0:8080
```

Verify health & database connectivity:

```bash
curl "http://127.0.0.1:8080/healthz?db=1"
```

### 2. Start the Next.js Frontend

```bash
cd frontend
cp .env.example .env.local   # Default BACKEND_URL=http://127.0.0.1:8080
pnpm install
pnpm dev
```

Visit:

- Public Website: <http://localhost:3000>
- Admin CMS: <http://localhost:3000/admin>

---

## Production Containers (Cloud Run Ready)

Both services include production multi-stage Dockerfiles listening on `PORT=8080`:

- **Backend (`backend/Dockerfile`)**: Multi-stage `rust:1-slim-bookworm` (LTO + symbol strip, pure `rustls`) → `gcr.io/distroless/cc-debian12:nonroot`.
- **Frontend (`frontend/Dockerfile`)**: Node 22 + `pnpm` → `next build` (`output: "standalone"`) running as non-root `nextjs` user; set `BACKEND_URL` at runtime to proxy `/api/*` seamlessly to the backend service.

---

## License

[MIT](./LICENSE) © 2026 [lijianqiao](https://github.com/lijianqiao)
