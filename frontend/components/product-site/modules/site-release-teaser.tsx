/**
 * 独立产品官网模块 7：更新日志摘要（SiteReleaseTeaser）
 *
 * - 无版本记录时返回 `null`；
 * - `classic` 保留最近 3 个版本卡片预览；
 * - 10 套新风格统一压缩为一行清晰摘要（版本号 · 日期 · 剥离 Markdown 后的首行 · 完整日志链接），
 *   避免把大段更新日志塞满首页。
 */

import Link from "next/link"
import type { ProductDetail } from "@/lib/types"
import type { SiteThemeKey } from "@/lib/site-themes"
import { getSiteLink, stripMarkdownFirstLine } from "@/lib/product-site"

interface SiteReleaseTeaserProps {
  product: ProductDetail
  theme: SiteThemeKey
  basePath: string
  previewQuery: string
}

export function SiteReleaseTeaser({
  product,
  theme,
  basePath,
  previewQuery,
}: SiteReleaseTeaserProps) {
  if (product.releases.length === 0) return null

  const changelogHref = `${getSiteLink(basePath, "/changelog")}${previewQuery}`

  if (theme === "classic") {
    const recentReleases = product.releases.slice(0, 3)
    return (
      <section className="py-16 border-b border-site-line">
        <div className="site-wrap space-y-8">
          <div className="flex items-end justify-between gap-4">
            <h2 className="site-h2 text-site-ink">近期更新</h2>
            <Link
              href={changelogHref}
              className="text-sm text-site-accent hover:underline"
            >
              查看全部 {product.releases.length} 个版本 →
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {recentReleases.map((rel) => (
              <div
                key={rel.id}
                className="rounded-site-card border border-site-line bg-site-bg p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2 tabular-mono text-xs">
                    <span className="font-medium text-site-accent">
                      {rel.version}
                    </span>
                    <span className="text-site-muted">{rel.release_date}</span>
                  </div>
                  <p className="text-[13.5px] leading-[1.65] text-site-muted line-clamp-4 whitespace-pre-line">
                    {stripMarkdownFirstLine(rel.changelog_md)}
                  </p>
                </div>
                <Link
                  href={changelogHref}
                  className="tabular-mono text-xs text-site-ink hover:underline"
                >
                  阅读完整日志 →
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>
    )
  }

  const latest = product.releases[0]
  const firstLine = stripMarkdownFirstLine(latest.changelog_md)

  const content = (
    <div
      className={`flex flex-wrap items-center gap-x-3.5 gap-y-1.5 text-[14px] text-site-muted ${
        theme === "stage" ||
        theme === "notes" ||
        theme === "full" ||
        theme === "cmd" ||
        theme === "ink"
          ? "justify-center text-center"
          : ""
      }`}
    >
      <span className="text-site-ink font-medium tabular-mono">
        最近更新 {latest.version} · {latest.release_date}
      </span>
      <span className="max-w-xl truncate">{firstLine}</span>
      <Link
        href={changelogHref}
        className={`font-medium hover:underline whitespace-nowrap ${
          theme === "stage" || theme === "notes"
            ? "text-site-accent"
            : "text-site-ink"
        }`}
      >
        完整日志 →
      </Link>
    </div>
  )

  if (theme === "mesh") {
    return (
      <section className="border-b border-site-line p-6 sm:px-10" data-reveal="">
        {content}
      </section>
    )
  }

  if (theme === "round") {
    return (
      <div className="pt-6" data-reveal="">
        {content}
      </div>
    )
  }

  return (
    <section className="py-6 sm:py-8" data-reveal="">
      <div className="site-wrap">{content}</div>
    </section>
  )
}
