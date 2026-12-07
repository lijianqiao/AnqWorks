/**
 * Band 4 全宽暖炭黑工程架构区内容（严格对齐 DESIGN.md v2.0.0）
 *
 * 位于全宽 `#181715` 暖炭黑横带内，彻底拉开相邻区块的明暗表面节奏；
 * 去除机械编号，右侧为 `#1f1e1b` + `#252320` 顶栏的可切换代码窗。
 */
"use client"

import { useState } from "react"

type CodeTabKey = "release" | "cache" | "health"

interface ArchitectureCodeBandProps {
  onOpenPalette: () => void
  latestVersion?: string
}

export function ArchitectureCodeBand({
  onOpenPalette,
  latestVersion = "v0.2.4",
}: ArchitectureCodeBandProps) {
  const [tab, setTab] = useState<CodeTabKey>("release")

  return (
    <div className="space-y-10">
      {/* 刊物级深色天头细线 */}
      <div className="pt-4 border-t border-[#2e2c28] flex items-center justify-between gap-4 text-xs tabular-mono text-[#8e8b82]">
        <span className="text-[#cc785c] tracking-[0.08em] uppercase">
          Engineering Craft
        </span>
        <span>Rust · Axum · Next.js</span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
        {/* 左 5 列：工程取舍说明 */}
        <div className="lg:col-span-5 space-y-5">
          <h2 className="display-lg text-[#faf9f5]">
            单人可长期维护的
            <br />
            极简工程架构
          </h2>
          <p className="text-[15px] leading-[1.7] text-[#a09d96]">
            桌面端追求 Rust + Win32 原生零冗余；Web 后端编译为约 20 MB 的
            Distroless 单二进制，配合 60 秒内存 TTL 缓存与 Supabase 全表
            RLS，把维护心智压到最低。
          </p>

          <div className="pt-1 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={onOpenPalette}
              className="press-btn h-10 px-5 rounded-[8px] bg-[#252320] hover:bg-[#2f2d29] border border-[#2e2c28] text-[#faf9f5] text-[14px] font-medium"
            >
              按 ⌘K 检索作品与文档
            </button>
          </div>
        </div>

        {/* 右 7 列：可切换标签的深炭黑代码窗 */}
        <div className="lg:col-span-7 rounded-[12px] bg-[#1f1e1b] border border-[#2e2c28] overflow-hidden">
          <div className="bg-[#252320] border-b border-[#2e2c28] px-4 py-2.5 flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-1" role="tablist">
              {(
                [
                  ["release", `${latestVersion}.md`],
                  ["cache", "cache.rs"],
                  ["health", "healthz.sh"],
                ] as Array<[CodeTabKey, string]>
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={tab === key}
                  onClick={() => setTab(key)}
                  className={`px-2.5 py-1 rounded-[6px] tabular-mono text-xs transition-colors ${
                    tab === key
                      ? "bg-[#181715] text-[#faf9f5]"
                      : "text-[#a09d96] hover:text-[#faf9f5]"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <span className="tabular-mono text-[11px] text-[#8e8b82]">
              RUST 2024 · AXUM
            </span>
          </div>

          <pre className="p-6 m-0 overflow-x-auto tabular-mono text-[13.5px] leading-[1.65] text-[#faf9f5]">
            {tab === "release" && (
              <code>
                <span className="text-[#8e8b82]">
                  # ZephBar（闪念）{latestVersion} — GitHub Releases
                </span>
                {"\n"}
                <span className="text-[#cc785c]">## Measured Baseline</span>
                {"\n"}- 单文件体积：
                <span className="text-[#e8e0d2]">~2.5 MB</span>（Rust + Win32 / Direct2D，零 Electron）
                {"\n"}- 后台静默内存：
                <span className="text-[#e8e0d2]">≤ 17 MB RAM</span> · 0.0% CPU
                {"\n"}- 300 万节点全盘检索：
                <span className="text-[#e8e0d2]">10–12 ms</span>（SIMD + mmap）
                {"\n\n"}
                <span className="text-[#cc785c]">## Verified Distribution</span>
                {"\n"}
                <span className="text-[#8e8b82]">HEAD 302 + SHA256SUMS.txt</span>{" "}
                lijianqiao/ZephBar
              </code>
            )}

            {tab === "cache" && (
              <code>
                <span className="text-[#8e8b82]">
                  {"// backend/src/cache/mod.rs — 进程内 TTL 热点缓存"}
                </span>
                {"\n"}
                <span className="text-[#cc785c]">pub async fn</span>{" "}
                get_or_load&lt;T, F&gt;(&amp;self, key: &amp;str, loader: F)
                -&gt; Result&lt;T&gt; {"{"}
                {"\n"}
                {"    "}
                <span className="text-[#cc785c]">if let</span> Some(hit) =
                self.read_valid(key).await {"{"}
                {"\n"}
                {"        "}
                <span className="text-[#8e8b82]">
                  {"// 命中内存缓存：响应耗时 ~1ms"}
                </span>
                {"\n"}
                {"        "}
                <span className="text-[#cc785c]">return</span> Ok(hit);
                {"\n"}
                {"    "}
                {"}"}
                {"\n"}
                {"    "}
                <span className="text-[#cc785c]">let</span> fresh =
                loader().await?;
                {"\n"}
                {"    "}self.insert(key, &amp;fresh, Duration::from_secs(
                <span className="text-[#e8e0d2]">60</span>)).await;
                {"\n"}
                {"    "}Ok(fresh)
                {"\n"}
                {"}"}
              </code>
            )}

            {tab === "health" && (
              <code>
                <span className="text-[#8e8b82]">
                  # 生产健康检查（Cloud Scheduler 每 3 天保活 Supabase）
                </span>
                {"\n"}$ curl -s https://api.anqworks.com/healthz?db=1 | jq
                {"\n\n"}
                {"{"}
                {"\n"}
                {"  "}
                <span className="text-[#e8e0d2]">&quot;status&quot;</span>:{" "}
                <span className="text-[#cc785c]">&quot;ok&quot;</span>,{"\n"}
                {"  "}
                <span className="text-[#e8e0d2]">&quot;database&quot;</span>:{" "}
                <span className="text-[#cc785c]">&quot;connected&quot;</span>,
                {"\n"}
                {"  "}
                <span className="text-[#e8e0d2]">
                  &quot;cache_hit_ms&quot;
                </span>
                : 1,{"\n"}
                {"  "}
                <span className="text-[#e8e0d2]">
                  &quot;rls_enforced&quot;
                </span>
                : true
                {"\n"}
                {"}"}
              </code>
            )}
          </pre>
        </div>
      </div>
    </div>
  )
}
