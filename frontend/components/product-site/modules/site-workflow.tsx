/**
 * 独立产品官网可选模块：工作原理 / 使用流程（SiteWorkflow）
 *
 * - 展示 1~4 步精简上手步骤（`01` / `02` / `03` ...），留空返回 `null`；
 * - 全量使用 `--site-*` 变量，自动适配 10 套风格与 classic（其中 `mesh` 共享边线、
 *   `ink` 窄栏居中宋体、`round` 融入左栏细线流）。
 */

import type { ProductSiteConfig } from "@/lib/types"
import type { SiteThemeKey } from "@/lib/site-themes"

interface SiteWorkflowProps {
  siteConfig: ProductSiteConfig
  theme: SiteThemeKey
}

export function SiteWorkflow({ siteConfig, theme }: SiteWorkflowProps) {
  const steps = siteConfig.workflow_steps
    .filter((s) => s.title.trim() || s.description.trim())
    .slice(0, 4)

  if (steps.length === 0) return null

  const colClass =
    steps.length === 1
      ? "grid-cols-1 max-w-xl"
      : steps.length === 2
        ? "grid-cols-1 md:grid-cols-2"
        : steps.length === 3
          ? "grid-cols-1 md:grid-cols-3"
          : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4"

  // 网格 mesh：共享边线格 + 角标十字
  if (theme === "mesh") {
    return (
      <section className="relative border-b border-site-line" data-reveal="">
        <div className="border-b border-site-line p-7 sm:p-10">
          <h2 className="site-h2 text-site-ink">使用流程</h2>
        </div>
        <div
          className={`grid ${colClass} divide-y md:divide-y-0 md:divide-x divide-site-line`}
        >
          {steps.map((step, idx) => (
            <div key={`${step.title}-${idx}`} className="p-7 sm:p-9 space-y-2.5">
              <div className="tabular-mono text-[12px] text-site-accent">
                0{idx + 1}
              </div>
              <h3 className="text-[18px] font-semibold tracking-[-0.01em] text-site-ink">
                {step.title}
              </h3>
              <p className="text-[14.5px] leading-[1.65] text-site-muted">
                {step.description}
              </p>
            </div>
          ))}
        </div>
        <span
          aria-hidden="true"
          className="hidden sm:block pointer-events-none select-none absolute -left-[7px] -bottom-[10px] text-site-muted/50 text-[15px] leading-none"
        >
          +
        </span>
        <span
          aria-hidden="true"
          className="hidden sm:block pointer-events-none select-none absolute -right-[7px] -bottom-[10px] text-site-muted/50 text-[15px] leading-none"
        >
          +
        </span>
      </section>
    )
  }

  // 素墨 ink：640px 居中宋体列表
  if (theme === "ink") {
    return (
      <section className="py-16 sm:py-24" data-reveal="">
        <div className="max-w-[640px] mx-auto px-5 space-y-10">
          <h2 className="font-site-heading text-[28px] font-medium text-center text-site-ink">
            使用流程
          </h2>
          <ol className="divide-y divide-site-line border-y border-site-line">
            {steps.map((step, idx) => (
              <li
                key={`${step.title}-${idx}`}
                className="py-6 flex items-baseline gap-5"
              >
                <span className="tabular-mono text-[13px] text-site-muted shrink-0">
                  0{idx + 1}
                </span>
                <div className="space-y-1.5 min-w-0">
                  <h3 className="font-site-heading text-[19px] text-site-ink">
                    {step.title}
                  </h3>
                  <p className="text-[14.5px] leading-[1.7] text-site-muted">
                    {step.description}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>
    )
  }

  // 圆角 round：紧凑无外边距，融入下半页左栏
  if (theme === "round") {
    return (
      <div className="py-8 border-b border-site-line space-y-5" data-reveal="">
        <h2 className="text-[22px] font-semibold text-site-ink">使用流程</h2>
        <ol className="space-y-4">
          {steps.map((step, idx) => (
            <li
              key={`${step.title}-${idx}`}
              className="flex items-start gap-4"
            >
              <span className="h-7 w-7 rounded-full bg-site-surface border border-site-line tabular-mono text-[12px] font-semibold text-site-ink inline-flex items-center justify-center shrink-0 mt-0.5">
                {idx + 1}
              </span>
              <div className="space-y-1 min-w-0">
                <h3 className="text-[15.5px] font-semibold text-site-ink">
                  {step.title}
                </h3>
                <p className="text-[14px] leading-[1.65] text-site-muted">
                  {step.description}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    )
  }

  const isCenteredHead =
    theme === "stage" || theme === "notes" || theme === "full" || theme === "cmd"

  return (
    <section
      className={
        theme === "classic"
          ? "py-16 border-b border-site-line"
          : "py-16 sm:py-24"
      }
      data-reveal=""
    >
      <div className="site-wrap space-y-10">
        <div className={isCenteredHead ? "text-center max-w-xl mx-auto" : ""}>
          <h2 className="site-h2 text-site-ink">使用流程</h2>
        </div>

        <ol className={`grid ${colClass} gap-5 sm:gap-6`}>
          {steps.map((step, idx) => (
            <li
              key={`${step.title}-${idx}`}
              className={
                theme === "slant"
                  ? "border-l border-site-line pl-5 space-y-2"
                  : "rounded-site-card border border-site-line bg-site-surface/75 p-6 space-y-2.5"
              }
            >
              <div className="tabular-mono text-[12px] font-semibold text-site-accent">
                STEP 0{idx + 1}
              </div>
              <h3 className="text-[17.5px] font-semibold text-site-ink leading-snug">
                {step.title}
              </h3>
              <p className="text-[14.5px] leading-[1.65] text-site-muted">
                {step.description}
              </p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
