"use client"

/**
 * 独立产品官网外壳（专属吸顶导航 + 移动端抽屉 + 专属页脚）
 *
 * 设计准则：
 * - 沿用 AnqWorks 温暖克制编辑感设计体系，使用 CSS 变量 `--product-accent` 表达各产品独立品牌色；
 * - 导航仅展示该产品实际启用的模块（无文档隐藏「文档」，开源免费产品隐藏「定价」）；
 * - 页脚仅在底部保留克制署名回链主站 `anqworks.cc`，不喧宾夺主。
 */

import { useState, type ReactNode } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import type { ProductDetail, ProductSiteConfig } from "@/lib/types"
import {
  getProductShortName,
  getSiteLink,
  MAIN_SITE_ORIGIN,
  resolveProductAccent,
} from "@/lib/product-site"
import { MicrosoftStoreIcon } from "@/components/ui/microsoft-store-icon"

interface ProductSiteShellProps {
  product: ProductDetail
  siteConfig: ProductSiteConfig
  docCount: number
  basePath: string
  isSubdomain: boolean
  children: ReactNode
}

export function ProductSiteShell({
  product,
  siteConfig,
  docCount,
  basePath,
  isSubdomain,
  children,
}: ProductSiteShellProps) {
  const pathname = usePathname()
  const [mobileOpen, setMobileOpen] = useState(false)

  const shortName = getProductShortName(product.name)
  const accent = resolveProductAccent(siteConfig)
  const hasDocs = docCount > 0
  const hasPricing = Boolean(product.pricing_enabled)
  const hasPrivacy = Boolean(product.privacy_policy_md?.trim())
  const hasTerms = Boolean(siteConfig.terms_md?.trim())
  const githubUrl = product.github_repo
    ? `https://github.com/${product.github_repo}`
    : ""
  const feedbackUrl =
    siteConfig.feedback_url || (githubUrl ? `${githubUrl}/issues` : "")

  const homeHref = getSiteLink(basePath, "/")
  const docsHref = getSiteLink(basePath, "/docs")
  const changelogHref = getSiteLink(basePath, "/changelog")
  const pricingHref = getSiteLink(basePath, "/pricing")
  const privacyHref = getSiteLink(basePath, "/privacy")
  const termsHref = getSiteLink(basePath, "/terms")

  const navItems: Array<{ label: string; href: string; matchPrefix: string }> = [
    { label: "概览", href: homeHref, matchPrefix: homeHref },
    ...(hasDocs
      ? [{ label: "文档", href: docsHref, matchPrefix: docsHref }]
      : []),
    {
      label: "更新日志",
      href: changelogHref,
      matchPrefix: changelogHref,
    },
    ...(hasPricing
      ? [{ label: "定价", href: pricingHref, matchPrefix: pricingHref }]
      : []),
  ]

  function isActive(item: { href: string; matchPrefix: string }): boolean {
    const current = pathname || "/"
    if (item.href === homeHref) {
      return current === homeHref || (isSubdomain && current === "/")
    }
    return (
      current === item.matchPrefix ||
      current.startsWith(`${item.matchPrefix}/`)
    )
  }

  const primaryCta = product.ms_store_url
    ? { href: product.ms_store_url, label: "微软商店安装", isStore: true }
    : product.download_url
      ? { href: product.download_url, label: `下载 ${shortName}`, isStore: false }
      : githubUrl
        ? { href: githubUrl, label: "GitHub 仓库", isStore: false }
        : null

  return (
    <div
      className="min-h-screen bg-[#faf9f5] text-[#141413] flex flex-col"
      style={{ ["--product-accent" as string]: accent }}
    >
      {/* 顶部半透明吸顶导航 */}
      <header className="sticky top-0 z-40 h-16 border-b border-[#e6dfd8]/90 bg-[#faf9f5]/85 backdrop-blur-md">
        <div className="wrap h-full flex items-center justify-between gap-4">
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
                  className="h-7 w-7 rounded-[7px] object-cover border border-[#e6dfd8] bg-white shrink-0"
                />
              ) : (
                <span
                  className="h-7 w-7 rounded-[7px] inline-flex items-center justify-center text-white font-serif text-[15px] shrink-0"
                  style={{ backgroundColor: "var(--product-accent)" }}
                  aria-hidden="true"
                >
                  {shortName.slice(0, 1).toUpperCase()}
                </span>
              )}
              <span className="font-medium text-[15px] tracking-[-0.01em] text-[#141413] truncate">
                {shortName}
              </span>
              {product.latest_version && (
                <span className="hidden sm:inline-flex tabular-mono text-[11px] px-2 py-0.5 rounded-full bg-[#efe9de] text-[#6c6a64] shrink-0">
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
                    key={item.href}
                    href={item.href}
                    className={`px-3 py-1.5 rounded-[7px] text-[13.5px] transition-colors ${
                      active
                        ? "bg-[#efe9de] text-[#141413] font-medium"
                        : "text-[#6c6a64] hover:text-[#141413] hover:bg-[#f5f0e8]"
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
                className="hidden sm:inline-flex h-9 w-9 items-center justify-center rounded-[8px] border border-[#e6dfd8] bg-[#faf9f5] hover:bg-[#f5f0e8] text-[#3d3d3a] hover:text-[#141413] transition-colors"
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
                className="press-btn h-9 px-3.5 rounded-[8px] text-white inline-flex items-center gap-1.5 text-[13px] font-medium transition-opacity hover:opacity-90"
                style={{ backgroundColor: "var(--product-accent)" }}
              >
                {primaryCta.isStore && <MicrosoftStoreIcon size={14} />}
                <span>{primaryCta.label}</span>
                <span aria-hidden="true">↗</span>
              </a>
            )}

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label="展开导航菜单"
              aria-expanded={mobileOpen}
              className="md:hidden h-9 w-9 inline-flex items-center justify-center rounded-[8px] border border-[#e6dfd8] bg-[#faf9f5] text-[#141413]"
            >
              {mobileOpen ? "✕" : "☰"}
            </button>
          </div>
        </div>

        {/* 移动端折叠导航 */}
        {mobileOpen && (
          <div className="md:hidden border-b border-[#e6dfd8] bg-[#faf9f5] px-6 py-3 space-y-1">
            {navItems.map((item) => {
              const active = isActive(item)
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`block px-3 py-2 rounded-[7px] text-[14px] ${
                    active
                      ? "bg-[#efe9de] text-[#141413] font-medium"
                      : "text-[#6c6a64]"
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

      {/* 专属产品页脚 */}
      <footer className="border-t border-[#e6dfd8] bg-[#f5f0e8]/70">
        <div className="wrap py-12 space-y-10">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
            <div className="md:col-span-6 space-y-3">
              <div className="flex items-center gap-2.5">
                {siteConfig.logo_url ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={siteConfig.logo_url}
                    alt={shortName}
                    className="h-6 w-6 rounded-[6px] object-cover border border-[#e6dfd8] bg-white"
                  />
                ) : (
                  <span
                    className="h-6 w-6 rounded-[6px] inline-flex items-center justify-center text-white font-serif text-[13px]"
                    style={{ backgroundColor: "var(--product-accent)" }}
                    aria-hidden="true"
                  >
                    {shortName.slice(0, 1).toUpperCase()}
                  </span>
                )}
                <span className="font-medium text-[15px] text-[#141413]">
                  {product.name}
                </span>
              </div>
              <p className="text-[13.5px] leading-[1.7] text-[#6c6a64] max-w-md">
                {product.summary}
              </p>
            </div>

            <div className="md:col-span-3 space-y-2.5">
              <div className="caption-upper text-[#6c6a64]">PRODUCT</div>
              <ul className="space-y-2 text-[13.5px] text-[#3d3d3a]">
                <li>
                  <Link href={homeHref} className="hover:text-[#141413]">
                    产品概览
                  </Link>
                </li>
                {hasDocs && (
                  <li>
                    <Link href={docsHref} className="hover:text-[#141413]">
                      使用与开发文档
                    </Link>
                  </li>
                )}
                <li>
                  <Link href={changelogHref} className="hover:text-[#141413]">
                    更新日志
                  </Link>
                </li>
                {hasPricing && (
                  <li>
                    <Link href={pricingHref} className="hover:text-[#141413]">
                      定价方案
                    </Link>
                  </li>
                )}
              </ul>
            </div>

            <div className="md:col-span-3 space-y-2.5">
              <div className="caption-upper text-[#6c6a64]">SUPPORT & LEGAL</div>
              <ul className="space-y-2 text-[13.5px] text-[#3d3d3a]">
                {hasPrivacy && (
                  <li>
                    <Link href={privacyHref} className="hover:text-[#141413]">
                      隐私策略
                    </Link>
                  </li>
                )}
                {hasTerms && (
                  <li>
                    <Link href={termsHref} className="hover:text-[#141413]">
                      服务条款
                    </Link>
                  </li>
                )}
                {feedbackUrl && (
                  <li>
                    <a
                      href={feedbackUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:text-[#141413]"
                    >
                      问题反馈 ↗
                    </a>
                  </li>
                )}
                {siteConfig.contact_email && (
                  <li>
                    <a
                      href={`mailto:${siteConfig.contact_email}`}
                      className="hover:text-[#141413] tabular-mono text-[12.5px]"
                    >
                      {siteConfig.contact_email}
                    </a>
                  </li>
                )}
              </ul>
            </div>
          </div>

          <div className="pt-6 border-t border-[#e6dfd8] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-[12.5px] text-[#6c6a64]">
            <div>
              © {new Date().getFullYear()} {shortName} · 由{" "}
              <a
                href={MAIN_SITE_ORIGIN}
                target="_blank"
                rel="noopener noreferrer"
                className="editorial-link"
              >
                AnqWorks
              </a>{" "}
              /{" "}
              <a
                href="https://github.com/lijianqiao"
                target="_blank"
                rel="noopener noreferrer"
                className="editorial-link"
              >
                lijianqiao
              </a>{" "}
              构建
            </div>
            {!isSubdomain && (
              <span className="tabular-mono text-[11px] px-2.5 py-0.5 rounded-full bg-[#efe9de] text-[#6c6a64]">
                站内预览模式 · 正式地址：{product.slug}.anqworks.cc
              </span>
            )}
          </div>
        </div>
      </footer>
    </div>
  )
}
