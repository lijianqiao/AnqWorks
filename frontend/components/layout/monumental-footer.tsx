/**
 * 暖炭黑页脚（footer-dark，严格对齐 frontend/DESIGN.md v2.0.0）
 *
 * - 底色 `#181715`、次级文字 `#a09d96`、分割线 `#2e2c28`、64px 纵向呼吸空间；
 * - 左侧衬线品牌锁标与个人简介，右侧作品直链、外部链接与 `/admin` 维护入口。
 */
import Link from "next/link"
import type { Product, SiteProfile } from "@/lib/types"

interface MonumentalFooterProps {
  profile: SiteProfile
  products: Product[]
}

export function MonumentalFooter({ profile, products }: MonumentalFooterProps) {
  return (
    <footer className="w-full bg-[#181715] text-[#a09d96] pt-16 pb-12">
      <div className="wrap">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-12 border-b border-[#2e2c28]">
          <div className="md:col-span-6 space-y-3.5 max-w-md">
            <div className="inline-flex items-center gap-2.5 text-[#faf9f5] font-serif text-[26px] font-normal tracking-[-0.02em]">
              <span
                aria-hidden="true"
                className="inline-block h-2.5 w-2.5 rounded-full bg-[#cc785c]"
              />
              <span>AnqWorks</span>
            </div>
            <p className="text-[14px] leading-[1.6] text-[#a09d96]">
              {profile.bio_md}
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
              {profile.social_links.map((link) => (
                <li key={`${link.label}-${link.url}`}>
                  <a
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-[#faf9f5] transition-colors"
                  >
                    {link.label} ↗
                  </a>
                </li>
              ))}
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

        <div className="pt-6 flex flex-wrap items-center justify-between gap-3 text-[12px] tabular-mono text-[#8e8b82]">
          <span>
            © {new Date().getFullYear()} {profile.display_name} · AnqWorks
          </span>
          <span>Rust Axum · Next.js · Supabase</span>
        </div>
      </div>
    </footer>
  )
}
