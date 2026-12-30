/**
 * 独立产品官网模块 2：主视觉画廊与演示视频（SiteVisual）
 *
 * - 通过 `resolveVisualMediaItems` 读取多图/视频列表（留空自动回退单张 `hero_image_url || cover_url`）；
 * - 全部为空时返回 `null`；
 * - 保留 11 套风格各自的中性色外框与投影（展台轻投影、斜幅压色带、网格共享细线等），
 *   内部交由 `MediaShowcase` 提供多场景 Tab 切换、静音视频播放与点击全屏灯箱。
 */

import type { ProductDetail, ProductSiteConfig } from "@/lib/types"
import type { SiteThemeKey } from "@/lib/site-themes"
import {
  getProductShortName,
  resolveVisualMediaItems,
} from "@/lib/product-site"
import { MediaShowcase } from "@/components/product-site/media-showcase"

interface SiteVisualProps {
  product: ProductDetail
  siteConfig: ProductSiteConfig
  theme: SiteThemeKey
}

export function SiteVisual({ product, siteConfig, theme }: SiteVisualProps) {
  const items = resolveVisualMediaItems(product, siteConfig)
  if (items.length === 0) return null

  const shortName = getProductShortName(product.name)

  if (theme === "mesh") {
    return (
      <section className="border-b border-site-line p-5 sm:p-8" data-reveal="">
        <MediaShowcase
          items={items}
          productName={shortName}
          mediaClassName="w-full max-h-[540px] object-contain border border-site-line bg-site-surface mx-auto"
        />
      </section>
    )
  }

  if (theme === "slant") {
    return (
      <section className="-mt-32 sm:-mt-44 relative z-10 pb-8" data-reveal="">
        <div className="site-wrap">
          <div className="rounded-site-card overflow-hidden border border-site-line bg-site-bg p-2.5 sm:p-3 shadow-[0_40px_90px_-24px_rgba(10,37,64,0.28)]">
            <MediaShowcase
              items={items}
              productName={shortName}
              mediaClassName="w-full max-h-[540px] object-contain rounded-[6px] mx-auto bg-site-bg"
            />
          </div>
        </div>
      </section>
    )
  }

  if (theme === "stage") {
    return (
      <section className="pt-4 pb-8" data-reveal="zoom">
        <div className="site-wrap">
          <div className="max-w-[920px] mx-auto rounded-site-card overflow-hidden border border-site-line/80 bg-site-bg p-2 sm:p-3 shadow-[0_34px_60px_-24px_rgba(0,0,0,0.25)]">
            <MediaShowcase
              items={items}
              productName={shortName}
              mediaClassName="w-full max-h-[540px] object-contain rounded-[12px] mx-auto"
            />
          </div>
        </div>
      </section>
    )
  }

  if (theme === "round") {
    return (
      <section className="py-6" data-reveal="">
        <div className="site-wrap">
          <div className="rounded-site-card bg-site-surface p-4 sm:p-7">
            <MediaShowcase
              items={items}
              productName={shortName}
              mediaClassName="w-full max-w-[880px] max-h-[520px] object-contain rounded-[12px] mx-auto bg-site-bg border border-site-line/60"
            />
          </div>
        </div>
      </section>
    )
  }

  if (theme === "ink") {
    return (
      <section className="pb-6" data-reveal="">
        <div className="site-wrap">
          <div className="border border-site-line bg-site-surface p-3 sm:p-4 shadow-[0_0_120px_rgba(255,255,255,0.06)]">
            <MediaShowcase
              items={items}
              productName={shortName}
              mediaClassName="w-full max-h-[520px] object-contain mx-auto"
            />
          </div>
        </div>
      </section>
    )
  }

  if (theme === "vinyl") {
    return (
      <section className="py-4" data-reveal="">
        <div className="site-wrap">
          <div className="rounded-site-card bg-site-surface p-4 sm:p-6">
            <MediaShowcase
              items={items}
              productName={shortName}
              mediaClassName="w-full max-h-[520px] object-contain rounded-[6px] mx-auto"
            />
          </div>
        </div>
      </section>
    )
  }

  // slate / cmd 默认细边框暗色展板
  return (
    <section
      className={theme === "cmd" ? "py-14 sm:py-20" : "pb-6"}
      data-reveal=""
    >
      <div className="site-wrap">
        <div className="max-w-[960px] mx-auto rounded-site-card border border-site-line bg-site-surface p-2.5 sm:p-3">
          <MediaShowcase
            items={items}
            productName={shortName}
            mediaClassName="w-full max-h-[540px] object-contain rounded-[8px] mx-auto"
          />
        </div>
      </div>
    </section>
  )
}
