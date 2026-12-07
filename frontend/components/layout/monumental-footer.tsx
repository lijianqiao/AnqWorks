/**
 * 暖炭黑页脚（footer-dark，严格对齐 frontend/DESIGN.md v2.0.0）
 *
 * - 开发者统一标识为 `lijianqiao`，并支持新开标签页跳转至 `https://github.com/lijianqiao`；
 * - 底部版权信息简洁克制：`© 2026 lijianqiao · AnqWorks`，移除技术栈广告字样；
 * - 自动兼容不带 `mailto:` 前缀的邮箱外链，避免相对路径 404。
 */
import Link from "next/link"
import type { Product, SiteProfile } from "@/lib/types"
import { BrandLogo } from "./brand-logo"

interface MonumentalFooterProps {
  profile: SiteProfile
  products: Product[]
}

const DEVELOPER_GITHUB = "https://github.com/lijianqiao"

function normalizeSocialHref(url: string): string {
  const trimmed = url.trim()
  if (
    !trimmed.startsWith("http://") &&
    !trimmed.startsWith("https://") &&
    !trimmed.startsWith("mailto:") &&
    trimmed.includes("@")
  ) {
    return `mailto:${trimmed}`
  }
  return trimmed
}

export function MonumentalFooter({ profile, products }: MonumentalFooterProps) {
  const developerName = profile.display_name?.trim() || "lijianqiao"
  const bioSuffix = profile.bio_md
    .replace(/^独立开发者(\s*(Anq|lijianqiao)（@lijianqiao）|\s*Anq|\s*lijianqiao)?[，,\s]*/i, "")
    .trim()

  return (
    <footer className="w-full bg-[#181715] text-[#a09d96] pt-16 pb-12">
      <div className="wrap">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-12 border-b border-[#2e2c28]">
          <div className="md:col-span-6 space-y-3.5 max-w-md">
            <div className="inline-flex items-center gap-3 text-[#faf9f5] font-serif text-[26px] font-normal tracking-[-0.02em]">
              <BrandLogo size={28} variant="light" />
              <span>AnqWorks</span>
            </div>
            <p className="text-[14px] leading-[1.65] text-[#a09d96]">
              独立开发者{" "}
              <a
                href={DEVELOPER_GITHUB}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#faf9f5] underline underline-offset-4 decoration-[#cc785c]/70 hover:text-[#cc785c] transition-colors font-medium"
              >
                {developerName}
              </a>
              {bioSuffix ? `，${bioSuffix}` : "。"}
            </p>
          </div>

          <div className="md:col-span-3 space-y-3">
            <div className="caption-upper text-[#faf9f5]">PRODUCTS</div>
            <ul className="space-y-2.5 text-[14px]">
              {products.map((product) => (
                <li key={product.id}>
                  <Link
                    href={`/products/${product.slug}`}
                    className="inline-flex items-center gap-2 hover:text-[#faf9f5] transition-colors"
                  >
                    <span>{product.name}</span>
                    {product.latest_version && (
                      <span className="tabular-mono text-[11px] text-[#8e8b82]">
                        {product.latest_version}
                      </span>
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="md:col-span-3 space-y-3">
            <div className="caption-upper text-[#faf9f5]">STUDIO</div>
            <ul className="space-y-2.5 text-[14px]">
              {profile.social_links.map((link) => {
                const href = normalizeSocialHref(link.url)
                const isHttp = href.startsWith("http")
                return (
                  <li key={`${link.label}-${link.url}`}>
                    <a
                      href={href}
                      target={isHttp ? "_blank" : undefined}
                      rel={isHttp ? "noopener noreferrer" : undefined}
                      className="hover:text-[#faf9f5] transition-colors"
                    >
                      {link.label} {isHttp ? "↗" : ""}
                    </a>
                  </li>
                )
              })}
              <li>
                <Link
                  href="/#writing"
                  className="hover:text-[#faf9f5] transition-colors"
                >
                  文章与随笔
                </Link>
              </li>
              <li>
                <Link
                  href="/admin"
                  className="hover:text-[#faf9f5] transition-colors"
                >
                  管理后台 (/admin)
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-6 text-[12px] tabular-mono text-[#8e8b82]">
          <span>
            © {new Date().getFullYear()} {developerName} · AnqWorks
          </span>
        </div>
      </div>
    </footer>
  )
}
