/**
 * 巨型字标页脚（MonumentalFooter）
 *
 * 全宽森林绿 `#0A5D3A` 收尾：
 * - 上半区：个人档案简介、作品直链、外部社交链接与 `/admin` 入口；
 * - 下半区：边缘齐平的满宽 `ANQWORKS` 巨型字标（光学负字距 -0.055em）。
 */
import Link from "next/link"
import type { Product, SiteProfile } from "@/lib/types"

interface MonumentalFooterProps {
  profile: SiteProfile
  products: Product[]
}

export function MonumentalFooter({ profile, products }: MonumentalFooterProps) {
  return (
    <footer className="relative z-20 w-full bg-[#0A5D3A] text-[#F5F5F2] pt-16 sm:pt-20 overflow-hidden">
      <div className="wrap">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-14 border-b border-[#F5F5F2]/15">
          <div className="md:col-span-5 space-y-4">
            <div className="inline-flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-[#FF5A1E]" />
              <span className="tabular-mono text-xs uppercase tracking-[0.1em] text-[#E1F45B]">
                {profile.display_name} · STUDIO
              </span>
            </div>
            <p className="text-sm sm:text-[15px] leading-relaxed text-[#F5F5F2]/80 max-w-md">
              {profile.bio_md}
            </p>
          </div>

          <div className="md:col-span-4 space-y-3">
            <div className="tabular-mono text-[11px] uppercase tracking-[0.08em] text-[#F5F5F2]/50">
              作品直达
            </div>
            <ul className="space-y-2 text-sm">
              {products.map((product) => (
                <li key={product.id}>
                  <Link
                    href={`/products/${product.slug}`}
                    className="u-link text-[#F5F5F2]/85 hover:text-[#E1F45B]"
                  >
                    <span>{product.name}</span>
                    {product.latest_version && (
                      <span className="tabular-mono text-[11px] text-[#E1F45B]/85">
                        {product.latest_version}
                      </span>
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="md:col-span-3 space-y-3">
            <div className="tabular-mono text-[11px] uppercase tracking-[0.08em] text-[#F5F5F2]/50">
              链接与维护
            </div>
            <ul className="space-y-2 text-sm">
              {profile.social_links.map((link) => (
                <li key={`${link.label}-${link.url}`}>
                  <a
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="u-link text-[#F5F5F2]/85 hover:text-[#E1F45B]"
                  >
                    {link.label} ↗
                  </a>
                </li>
              ))}
              <li>
                <Link
                  href="/admin"
                  className="u-link text-[#F5F5F2]/70 hover:text-[#E1F45B]"
                >
                  管理后台 (/admin)
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-5 pb-6 text-[11px] tabular-mono text-[#F5F5F2]/55">
          <span>© {new Date().getFullYear()} ANQWORKS · LIGHT PRECISION STUDIO</span>
          <span>RUST AXUM · NEXT.JS · GITHUB RELEASES</span>
        </div>
      </div>

      {/* 巨型满宽字标 */}
      <div className="wrap pb-2 select-none" aria-hidden="true">
        <div className="font-bold text-[#F5F5F2] text-[clamp(3.2rem,13.6vw,11.6rem)] leading-[0.82] tracking-[-0.055em] translate-y-[10%] whitespace-nowrap">
          ANQWORKS
        </div>
      </div>
    </footer>
  )
}
