"use client"

/**
 * 独立产品官网外壳（挂载 `data-site-theme` + 专属导航 + 移动端抽屉 + 专属页脚）
 *
 * 设计准则：
 * - 最外层通过 `getSiteThemeAttrs(theme, accent_color)` 注入风格作用域与可选强调色覆盖；
 * - 全部颜色走 `--site-*` / `site-*` 变量，零写死色值，自动适配 5 套浅色 + 5 套深色 + classic；
 * - 主按钮统一由 `resolvePrimaryCta()` 推导，无链接时不留空位；
 * - 预览模式携带 `?preview_theme=` 时在站内跳转自动保持预览风格，方便快速切换检验子页面。
 */

import { useState, type ReactNode } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import type { ProductDetail, ProductSiteConfig } from "@/lib/types"
import {
  getProductShortName,
  getSiteLink,
  MAIN_SITE_ORIGIN,
  resolvePrimaryCta,
} from "@/lib/product-site"
import {
  getSiteThemeAttrs,
  SITE_THEMES,
  type SiteThemeKey,
} from "@/lib/site-themes"
import { MicrosoftStoreIcon } from "@/components/ui/microsoft-store-icon"

interface ProductSiteShellProps {
  product: ProductDetail
  siteConfig: ProductSiteConfig
  theme: SiteThemeKey
  docCount: number
  basePath: string
  isSubdomain: boolean
  previewTheme: SiteThemeKey | null
  children: ReactNode
}

export function ProductSiteShell({
  product,
  siteConfig,
  theme,
  docCount,
  basePath,
  isSubdomain,
  previewTheme,
  children,
}: ProductSiteShellProps) {
  const pathname = usePathname()
  const [mobileOpen, setMobileOpen] = useState(false)

  const themeAttrs = getSiteThemeAttrs(theme, siteConfig.accent_color)
  const shortName = getProductShortName(product.name)
  const hasDocs = docCount > 0
  const hasPricing = Boolean(product.pricing_enabled)
  const hasPrivacy = Boolean(product.privacy_policy_md?.trim())
  const hasTerms = Boolean(siteConfig.terms_md?.trim())
  const githubUrl = product.github_repo
    ? `https://github.com/${product.github_repo}`
    : ""
  const feedbackUrl =
    siteConfig.feedback_url || (githubUrl ? `${githubUrl}/issues` : "")
  const primaryCta = resolvePrimaryCta(product, siteConfig, shortName)
  const isDarkTheme =
    theme !== "classic" && SITE_THEMES[theme].group === "dark"

  const previewQuery =
    !isSubdomain && previewTheme ? `?preview_theme=${previewTheme}` : ""
  const linkWithPreview = (subpath: string) =>
    `${getSiteLink(basePath, subpath)}${previewQuery}`

  const homeHref = linkWithPreview("/")
  const docsHref = linkWithPreview("/docs")
  const changelogHref = linkWithPreview("/changelog")
  const pricingHref = linkWithPreview("/pricing")
  const privacyHref = linkWithPreview("/privacy")
  const termsHref = linkWithPreview("/terms")

  const homeMatch = getSiteLink(basePath, "/")
  const docsMatch = getSiteLink(basePath, "/docs")
  const changelogMatch = getSiteLink(basePath, "/changelog")
  const pricingMatch = getSiteLink(basePath, "/pricing")

  const navItems: Array<{ label: string; href: string; matchPrefix: string }> = [
    { label: "概览", href: homeHref, matchPrefix: homeMatch },
    ...(hasDocs
      ? [{ label: "文档", href: docsHref, matchPrefix: docsMatch }]
      : []),
    { label: "更新日志", href: changelogHref, matchPrefix: changelogMatch },
    ...(hasPricing
      ? [{ label: "定价", href: pricingHref, matchPrefix: pricingMatch }]
      : []),
  ]

  function isActive(item: { matchPrefix: string }): boolean {
    const current = pathname || "/"
    if (item.matchPrefix === homeMatch) {
      return current === homeMatch || (isSubdomain && current === "/")
    }
    return (
      current === item.matchPrefix ||
      current.startsWith(`${item.matchPrefix}/`)
    )
  }

  const isSlantHome =
    theme === "slant" &&
    ((pathname || "/") === homeMatch ||
      (isSubdomain && (pathname || "/") === "/"))

  return (
    <div
      {...themeAttrs}
      className="min-h-screen bg-site-bg text-site-ink flex flex-col"
    >
      {/* 顶部导航栏（斜幅首页顶部自动融入海军蓝斜切区） */}
      <header
        className={`sticky top-0 z-40 h-16 border-b backdrop-blur-md transition-colors ${
          isSlantHome
            ? "bg-site-ink/95 text-white border-white/15"
            : "bg-site-bg/90 text-site-ink border-site-line"
        }`}
      >
        <div className="site-wrap h-full flex items-center justify-between gap-4">
          <div className="flex items-center gap-6 min-w-0">
            <Link
              href={homeHref}
              className="flex items-center gap-2.5 min-w-0 group"
            >
              {siteConfig.logo_url ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={siteConfig.logo_url}
                  alt={shortName}
                  className="h-7 w-7 rounded-[7px] object-cover border border-site-line bg-site-surface shrink-0"
                />
              ) : (
                <span
                  className="h-7 w-7 rounded-[7px] inline-flex items-center justify-center bg-site-accent text-site-on-accent font-site-heading text-[15px] font-semibold shrink-0"
                  aria-hidden="true"
                >
                  {shortName.slice(0, 1).toUpperCase()}
                </span>
              )}
              <span className="font-semibold text-[15px] tracking-[-0.01em] truncate max-w-[180px] sm:max-w-[260px]">
                {shortName}
              </span>
              {product.latest_version && (
                <span
                  className={`hidden sm:inline-flex tabular-mono text-[11px] px-2 py-0.5 rounded-full shrink-0 ${
                    isSlantHome
                      ? "bg-white/12 text-white/80"
                      : "bg-site-surface text-site-muted border border-site-line"
                  }`}
                >
                  {product.latest_version}
                </span>
              )}
            </Link>

            <nav
              aria-label="产品站点导航"
              className="hidden md:flex items-center gap-1"
            >
              {navItems.map((item) => {
                const active = isActive(item)
                return (
                  <Link
                    key={item.matchPrefix}
                    href={item.href}
                    className={`px-3 py-1.5 rounded-[7px] text-[13.5px] transition-colors whitespace-nowrap ${
                      isSlantHome
                        ? active
                          ? "bg-white/15 text-white font-medium"
                          : "text-white/75 hover:text-white hover:bg-white/10"
                        : active
                          ? "bg-site-surface text-site-ink font-medium"
                          : "text-site-muted hover:text-site-ink hover:bg-site-surface/70"
                    }`}
                  >
                    {item.label}
                  </Link>
                )
              })}
            </nav>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {githubUrl && primaryCta?.href !== githubUrl && (
              <a
                href={githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="GitHub 仓库"
                title={product.github_repo}
                className={`hidden sm:inline-flex h-9 w-9 items-center justify-center rounded-site-button border transition-colors ${
                  isSlantHome
                    ? "border-white/20 text-white/80 hover:text-white hover:bg-white/10"
                    : "border-site-line bg-site-bg text-site-muted hover:text-site-ink hover:bg-site-surface"
                }`}
              >
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path d="M12 0.297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61-.546-1.385-1.335-1.755-1.335-1.755-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
                </svg>
              </a>
            )}

            {primaryCta && (
              <a
                href={primaryCta.href}
                target="_blank"
                rel="noopener noreferrer"
                className={`press-btn h-9 px-4 rounded-site-button inline-flex items-center gap-1.5 text-[13px] font-medium transition-all whitespace-nowrap ${
                  theme === "cmd" || theme === "mesh"
                    ? "bg-site-ink text-site-bg hover:brightness-90"
                    : "bg-site-accent text-site-on-accent"
                } ${isDarkTheme ? "hover:brightness-110" : "hover:brightness-95"}`}
              >
                {primaryCta.isStore && <MicrosoftStoreIcon size={14} />}
                <span className="max-w-[140px] truncate">{primaryCta.label}</span>
              </a>
            )}

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label="展开导航菜单"
              aria-expanded={mobileOpen}
              className={`md:hidden h-9 w-9 inline-flex items-center justify-center rounded-site-button border ${
                isSlantHome
                  ? "border-white/25 text-white"
                  : "border-site-line bg-site-bg text-site-ink"
              }`}
            >
              {mobileOpen ? "✕" : "☰"}
            </button>
          </div>
        </div>

        {/* 移动端折叠导航 */}
        {mobileOpen && (
          <div className="md:hidden border-b border-site-line bg-site-bg text-site-ink px-5 py-3 space-y-1">
            {navItems.map((item) => {
              const active = isActive(item)
              return (
                <Link
                  key={item.matchPrefix}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`block px-3 py-2.5 rounded-[7px] text-[14px] ${
                    active
                      ? "bg-site-surface text-site-ink font-medium"
                      : "text-site-muted"
                  }`}
                >
                  {item.label}
                </Link>
              )
            })}
          </div>
        )}
      </header>

      {/* 页面主体 */}
      <div className="flex-1">{children}</div>

      {/* 专属产品页脚（克制简约，不重复堆砌简介） */}
      <footer className="border-t border-site-line bg-site-surface/50 text-site-muted">
        <div className="site-wrap py-10 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 text-[13.5px]">
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
              <Link
                href={homeHref}
                className="font-medium text-site-ink inline-flex items-center gap-2"
              >
                {siteConfig.logo_url ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={siteConfig.logo_url}
                    alt={shortName}
                    className="h-5 w-5 rounded-[5px] object-cover border border-site-line"
                  />
                ) : (
                  <span
                    className="h-5 w-5 rounded-[5px] inline-flex items-center justify-center bg-site-accent text-site-on-accent text-[11px] font-semibold"
                    aria-hidden="true"
                  >
                    {shortName.slice(0, 1).toUpperCase()}
                  </span>
                )}
                <span>{shortName}</span>
              </Link>
              {hasDocs && (
                <Link
                  href={docsHref}
                  className="hover:text-site-ink transition-colors"
                >
                  文档
                </Link>
              )}
              <Link
                href={changelogHref}
                className="hover:text-site-ink transition-colors"
              >
                更新日志
              </Link>
              {hasPricing && (
                <Link
                  href={pricingHref}
                  className="hover:text-site-ink transition-colors"
                >
                  定价
                </Link>
              )}
              {hasPrivacy && (
                <Link
                  href={privacyHref}
                  className="hover:text-site-ink transition-colors"
                >
                  隐私策略
                </Link>
              )}
              {hasTerms && (
                <Link
                  href={termsHref}
                  className="hover:text-site-ink transition-colors"
                >
                  服务条款
                </Link>
              )}
              {feedbackUrl && (
                <a
                  href={feedbackUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-site-ink transition-colors"
                >
                  问题反馈 ↗
                </a>
              )}
              {siteConfig.contact_email && (
                <a
                  href={`mailto:${siteConfig.contact_email}`}
                  className="hover:text-site-ink transition-colors tabular-mono text-[12.5px]"
                >
                  {siteConfig.contact_email}
                </a>
              )}
            </div>

            <div className="text-[12.5px]">
              © {new Date().getFullYear()} {shortName} ·{" "}
              <a
                href={MAIN_SITE_ORIGIN}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-site-ink underline underline-offset-4"
              >
                AnqWorks
              </a>
            </div>
          </div>

          {!isSubdomain && (
            <div className="pt-4 border-t border-site-line/70 flex flex-wrap items-center justify-between gap-2 text-[11.5px] tabular-mono">
              <span>
                预览模式 · 当前风格：
                {theme === "classic"
                  ? "现有样式 (classic)"
                  : `${SITE_THEMES[theme].name} (${theme})`}
              </span>
              <span>正式子域名：{product.slug}.anqworks.cc</span>
            </div>
          )}
        </div>
      </footer>
    </div>
  )
}
