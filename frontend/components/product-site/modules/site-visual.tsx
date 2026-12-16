/**
 * 独立产品官网模块 2：主视觉截图（SiteVisual）
 *
 * - 优先取 `site_config.hero_image_url`，空时回退 `product.cover_url`；都空则返回 `null`；
 * - 严格使用 `object-contain` + 最大高度，确保竖屏/超宽屏截图均不被错误裁切；
 * - 按风格切换中性色外框与投影（展台轻缩放投影、斜幅压在色带边缘、网格共享边线格等）。
 */

import type { ProductDetail, ProductSiteConfig } from "@/lib/types"
import type { SiteThemeKey } from "@/lib/site-themes"
import { getProductShortName } from "@/lib/product-site"

interface SiteVisualProps {
  product: ProductDetail
  siteConfig: ProductSiteConfig
  theme: SiteThemeKey
}

export function SiteVisual({ product, siteConfig, theme }: SiteVisualProps) {
  const imageUrl = siteConfig.hero_image_url || product.cover_url
  if (!imageUrl) return null

  const shortName = getProductShortName(product.name)

  if (theme === "mesh") {
    return (
      <section className="border-b border-site-line p-5 sm:p-8" data-reveal="">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={imageUrl}
          alt={`${shortName} 界面预览`}
          className="w-full max-h-[540px] object-contain border border-site-line bg-site-surface mx-auto"
        />
      </section>
    )
  }

  if (theme === "slant") {
    return (
      <section className="-mt-32 sm:-mt-44 relative z-10 pb-8" data-reveal="">
        <div className="site-wrap">
          <div className="rounded-site-card overflow-hidden border border-site-line bg-site-bg shadow-[0_40px_90px_-24px_rgba(10,37,64,0.28)]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={imageUrl}
              alt={`${shortName} 界面预览`}
              className="w-full max-h-[540px] object-contain mx-auto bg-site-bg"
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
          <div className="max-w-[920px] mx-auto rounded-site-card overflow-hidden border border-site-line/80 bg-site-bg shadow-[0_34px_60px_-24px_rgba(0,0,0,0.25)]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={imageUrl}
              alt={`${shortName} 界面预览`}
              className="w-full max-h-[540px] object-contain mx-auto"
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
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={imageUrl}
              alt={`${shortName} 界面预览`}
              className="w-full max-w-[880px] max-h-[520px] object-contain rounded-[12px] mx-auto bg-site-bg border border-site-line/60"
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
          <div className="border border-site-line bg-site-surface shadow-[0_0_120px_rgba(255,255,255,0.06)]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={imageUrl}
              alt={`${shortName} 界面预览`}
              className="w-full max-h-[520px] object-contain mx-auto"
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
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={imageUrl}
              alt={`${shortName} 界面预览`}
              className="w-full max-h-[520px] object-contain rounded-[6px] mx-auto"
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
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={imageUrl}
            alt={`${shortName} 界面预览`}
            className="w-full max-h-[540px] object-contain rounded-[8px] mx-auto"
          />
        </div>
      </div>
    </section>
  )
}
