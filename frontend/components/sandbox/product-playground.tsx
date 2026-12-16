/**
 * Supabase 风格悬浮软件真实 UI 双窗（ProductPlayground — 全项目动态联动版）
 *
 * 改进要点：
 * 1. Tab 栏永远独占第一行，「查看 ** 完整说明与版本日志 →」永远对齐在第二行，不再随屏宽跳行；
 * 2. 切换任意作品（ZephBar / lolPing-rust / cmdb-ai / NCM / ITAssets 及后台新增作品）时，
 *    左侧主交互窗口、右上角工程洞察窗与右下角项目直链卡全部同步切换为该项目的真实交互体验；
 * 3. 左右两列严格顶部齐平（去除错层下坠），呈现瑞士平面网格的秩序感。
 */
"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import { AnimatePresence, motion, useReducedMotion } from "motion/react"
import type { Product } from "@/lib/types"
import { EXPO_OUT, SPRING_PRECISION } from "@/lib/motion-tokens"
import { MicrosoftStoreIcon } from "@/components/ui/microsoft-store-icon"
import { getProductSiteUrl } from "@/lib/product-site"

interface InteractiveCommand {
  id: string
  cmd: string
  label: string
  meta: string
  response: string
  triggersApproval?: boolean
}

interface ProductShowcaseConfig {
  windowTitle: string
  windowBadge: string
  engineLabel: string
  toggleA: string
  toggleB: string
  statusBadge: string
  placeholder: string
  initialFeedback: string
  commands: InteractiveCommand[]
  inspectorTitle: string
  inspectorBadge: string
  inspectorMetrics: Array<{ label: string; value: string; accent?: boolean }>
  showMemorySlider?: boolean
}

const SHOWCASE_BY_SLUG: Record<string, ProductShowcaseConfig> = {
  zephbar: {
    windowTitle: "ZephBar（闪念）— Alt + Space",
    windowBadge: "~2.5 MB EXE",
    engineLabel: "WIN32 / DIRECT2D",
    toggleA: "ZephIndexSvc",
    toggleB: "Everything 桥接",
    statusBadge: "0.0% Idle CPU",
    placeholder: "输入 file / ocr / clip / n...",
    initialFeedback:
      "Alt + Space 就绪 · 输入 file / ocr / clip / n 或点击条目体验原生速度",
    commands: [
      {
        id: "zb-file",
        cmd: "file",
        label: "全盘 300 万节点文件秒搜",
        meta: "SIMD + mmap · 10–12 ms",
        response: "检索 3,024,180 个本地节点命中 18 项 · 耗时 11.2 ms",
      },
      {
        id: "zb-ocr",
        cmd: "ocr",
        label: "Ctrl + V 截图识图与在线翻译",
        meta: "/ocr · 离线词典 / LLM",
        response:
          "/ocr 已识别剪贴板截图文字并翻译完成 · 顶部微胶囊反馈（不抢当前焦点）",
      },
      {
        id: "zb-clip",
        cmd: "clip",
        label: "隐私优先剪贴板回溯",
        meta: "自动跳过密码管理器",
        response:
          "已回溯最近 20 条文本/色块/路径记录（已自动过滤 1Password / Bitwarden）",
      },
      {
        id: "zb-note",
        cmd: "n",
        label: "闪念速记（输入 n 即刻记一条）",
        meta: "本地落盘 · 不抢焦点",
        response: "闪念速记已写入本地 Markdown 笔记 · 0.4 ms",
      },
    ],
    inspectorTitle: "Activity Inspector",
    inspectorBadge: "Rust + Win32 原生",
    inspectorMetrics: [],
    showMemorySlider: true,
  },
  "lolping-rust": {
    windowTitle: "lolPing — 桌面信号与开黑控制台",
    windowBadge: "v3.3.2 · RUST",
    engineLabel: "P2P / RUSTLS RELAY",
    toggleA: "LAN 局域网直连 (2 ms)",
    toggleB: "rustls 加密中继 (28 ms)",
    statusBadge: "中 / EN 双语互通",
    placeholder: "输入 ping / emote / voice / vote...",
    initialFeedback:
      "零服务器零账号 · 按住 Alt 发信号、Ctrl 放表情、V 键按住说话，队友同屏同步",
    commands: [
      {
        id: "lp-ping",
        cmd: "ping",
        label: "Alt + 拖拽 · 屏幕任意位置发信号轮盘",
        meta: "正在路上 / 敌人不见了",
        response:
          "已向队伍广播「敌人不见了」坐标 (0.64, 0.42) · 3 位队友同屏实时渲染",
      },
      {
        id: "lp-emote",
        cmd: "emote",
        label: "Ctrl + 拖拽 · 快捷发送表情与 6 种文字特效",
        meta: "跨语言自动本地化",
        response:
          "已发送表情至队友屏幕，英文系统队友自动显示对应英文提示",
      },
      {
        id: "lp-voice",
        cmd: "voice",
        label: "按住 V 键 · 低延迟加密语音对讲",
        meta: "LAN 直连 / 公共中继",
        response: "语音通道已就绪 · 当前走 rustls 加密传输，零账号绑定",
      },
      {
        id: "lp-vote",
        cmd: "vote",
        label: "队伍面板与一键发起趣味投票",
        meta: "20 位短队伍码",
        response: "已生成 20 位队伍邀请码（附 GitHub / Gitee 双源下载地址）",
      },
    ],
    inspectorTitle: "Network & Sync Telemetry",
    inspectorBadge: "ZERO SERVER",
    inspectorMetrics: [
      { label: "同局域网通信", value: "UDP 直连 · ~2 ms", accent: true },
      { label: "跨网加密中继", value: "8 节点 rustls 加密" },
      { label: "队伍邀请码长度", value: "20 位紧凑短码" },
      { label: "双源自动更新", value: "GitHub + Gitee 免代理" },
    ],
  },
  "cmdb-ai": {
    windowTitle: "cmdb-ai — AI 网络运维助手 (ent-agent)",
    windowBadge: "FASTAPI + REACT 19",
    engineLabel: "AGENT + HITL GUARD",
    toggleA: "Model: Balanced",
    toggleB: "Model: Strong",
    statusBadge: "WebSocket Streaming",
    placeholder: "输入 query / probe / policy / reboot...",
    initialFeedback:
      "自然语言查 CMDB、多厂商 Netmiko 执行与严密人机协同（HITL）高危变更审批",
    commands: [
      {
        id: "ca-query",
        cmd: "query",
        label: "查询核心交换机运行配置与 CMDB 拓扑",
        meta: "Cisco / Huawei / H3C / Juniper",
        response:
          "已通过 Netmiko 采集 CORE-SW-01 running-config，返回结构化摘要（412 tokens）",
      },
      {
        id: "ca-probe",
        cmd: "probe",
        label: "批量 TCP 端口健康探测与状态诊断",
        meta: "Async Probe · 实时流式",
        response:
          "探测 12 台网络节点：11 台在线（平均 4.2 ms），1 台 BGP 邻接抖动已标注",
      },
      {
        id: "ca-policy",
        cmd: "policy",
        label: "核验命令白名单免审与黑名单拦截策略",
        meta: "RBAC + 审计日志",
        response:
          "只读命令（show / display）命中白名单自动放行；reload / erase 强制拦截",
      },
      {
        id: "ca-reboot",
        cmd: "reboot",
        label: "尝试重启核心设备（触发 HITL 审批门禁）",
        meta: "高危变更 · 人工审批",
        response:
          "高危变更已被安全门禁拦截，状态挂起为 PENDING，等待运维负责人审批。",
        triggersApproval: true,
      },
    ],
    inspectorTitle: "Engineering & Safety Baseline",
    inspectorBadge: "HITL ENFORCED",
    inspectorMetrics: [
      { label: "后端测试覆盖", value: "1,120+ pytest 用例", accent: true },
      { label: "前端测试覆盖", value: "169+ Vitest 用例" },
      { label: "多厂商支持", value: "Cisco / Huawei / H3C / Juniper" },
      { label: "知识库检索引擎", value: "pgvector + ripgrep" },
    ],
  },
  ncm: {
    windowTitle: "NCM — 企业级网络配置管理平台",
    windowBadge: "VUE 3 + FASTAPI",
    engineLabel: "SCRAPLI / NORNIR",
    toggleA: "Async Scrapli",
    toggleB: "Celery Worker",
    statusBadge: "H3C / Huawei / Cisco",
    placeholder: "输入 diff / push / scan / lldp...",
    initialFeedback:
      "多厂商配置自动备份、差异对比、Jinja2 模板批量下发与 LLDP 物理拓扑可视化",
    commands: [
      {
        id: "ncm-diff",
        cmd: "diff",
        label: "多厂商设备配置自动备份与逐行 Diff",
        meta: "版本归档 · 变更告警",
        response:
          "检测到 SW-ACCESS-08 较昨日新增 2 条 VLAN Trunk 配置，已触发配置变更告警",
      },
      {
        id: "ncm-push",
        cmd: "push",
        label: "Jinja2 模板批量下发（支持 OTP 与断点续传）",
        meta: "Nornir 并发引擎",
        response:
          "OTP 动态口令校验通过，24/24 台设备模板下发成功，零中断回滚点已留存",
      },
      {
        id: "ncm-scan",
        cmd: "scan",
        label: "SNMP / SSH 网段资产发现与设备指纹识别",
        meta: "自动 CMDB 对账",
        response:
          "扫描 10.20.0.0/22 发现 46 台网络设备，自动识别 H3C Comware / Huawei VRP 指纹",
      },
      {
        id: "ncm-lldp",
        cmd: "lldp",
        label: "LLDP 邻居采集与物理拓扑可视化",
        meta: "vis-network 拓扑图",
        response:
          "已汇总 84 条 LLDP 链路关系并刷新物理拓扑视图，检测到 0 条异常环路",
      },
    ],
    inspectorTitle: "Automation Stack",
    inspectorBadge: "ENTERPRISE",
    inspectorMetrics: [
      { label: "网络执行层", value: "Scrapli (Async) + Nornir", accent: true },
      { label: "支持设备厂商", value: "H3C · Huawei · Cisco" },
      { label: "后端与队列", value: "FastAPI + SQLAlchemy 2 + Celery" },
      { label: "前端与拓扑", value: "Vue 3 + Naive UI + vis-network" },
    ],
  },
  itassets: {
    windowTitle: "ITAssets — 企业 IT 资产全生命周期平台",
    windowBadge: "DJANGO · 15 ★",
    engineLabel: "PYTHON / DJANGO",
    toggleA: "资产台账视图",
    toggleB: "维修统计视图",
    statusBadge: "MySQL + Audit Log",
    placeholder: "输入 asset / repair / qr / audit...",
    initialFeedback:
      "轻量实用的企业 IT 资产与维修管理平台：资产台账、工单耗时、二维码与审计日志",
    commands: [
      {
        id: "it-asset",
        cmd: "asset",
        label: "企业硬件资产台账检索与状态流转",
        meta: "在用 / 闲置 / 报废",
        response:
          "已筛选研发部在用设备 128 台，按部门与供应商维度实时汇总资产价值",
      },
      {
        id: "it-repair",
        cmd: "repair",
        label: "资产维修工单登记与耗时统计图表",
        meta: "供应商 SLA 追踪",
        response:
          "本月累计闭环 9 单硬件维修，平均修复耗时 1.8 天，图表数据已同步",
      },
      {
        id: "it-qr",
        cmd: "qr",
        label: "自动生成单资产专属识别二维码",
        meta: "扫码盘点入库",
        response:
          "已为资产编号 IT-2026-0419 生成高清盘点二维码并归档至 media/",
      },
      {
        id: "it-audit",
        cmd: "audit",
        label: "全流程操作审计日志追溯",
        meta: "新增 / 变更 / 领用",
        response:
          "操作审计日志正常留存：完整记录操作人、时间戳与变更前后字段快照",
      },
    ],
    inspectorTitle: "Platform Modules",
    inspectorBadge: "15 ★ OPEN SOURCE",
    inspectorMetrics: [
      { label: "核心业务模块", value: "资产台账 + 维修工单", accent: true },
      { label: "组织维度", value: "部门与供应商关联管理" },
      { label: "盘点与可视化", value: "自动二维码 + 统计图表" },
      { label: "技术栈", value: "Python · Django · MySQL · SimpleUI" },
    ],
  },
}

function buildFallbackConfig(product: Product): ProductShowcaseConfig {
  return {
    windowTitle: `${product.name} — Interactive Preview`,
    windowBadge: product.latest_version || product.status.toUpperCase(),
    engineLabel: (product.platforms[0] || "OPEN SOURCE").toUpperCase(),
    toggleA: product.platforms[0] || "Overview",
    toggleB: product.platforms[1] || "Releases",
    statusBadge: product.status.toUpperCase(),
    placeholder: "筛选项目核心特性...",
    initialFeedback: product.summary,
    commands: [
      {
        id: "gen-1",
        cmd: "info",
        label: `查看 ${product.name} 项目简介`,
        meta: product.latest_version || "Latest",
        response: product.summary,
      },
      {
        id: "gen-2",
        cmd: "repo",
        label: "源码仓库与开源分发",
        meta: product.github_repo || "GitHub",
        response: `仓库地址：${product.github_repo || product.download_url}`,
      },
    ],
    inspectorTitle: "Project Snapshot",
    inspectorBadge: product.status.toUpperCase(),
    inspectorMetrics: [
      { label: "最新版本", value: product.latest_version || "-", accent: true },
      {
        label: "支持平台 / 技术栈",
        value: product.platforms.join(" · ") || "Open Source",
      },
    ],
  }
}

interface ProductPlaygroundProps {
  products: Product[]
  selectedSlug?: string
  onSelectSlug?: (slug: string) => void
}

export function ProductPlayground({
  products,
  selectedSlug: controlledSlug,
  onSelectSlug,
}: ProductPlaygroundProps) {
  const reducedMotion = useReducedMotion()
  const [internalSlug, setInternalSlug] = useState(products[0]?.slug ?? "")
  const activeSlug = controlledSlug ?? internalSlug

  const [query, setQuery] = useState("")
  const [toolCount, setToolCount] = useState(3)
  const [toggleState, setToggleState] = useState<Record<string, boolean>>({})
  const [feedbackBySlug, setFeedbackBySlug] = useState<Record<string, string>>(
    {}
  )
  const [approvalPending, setApprovalPending] = useState(false)
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null)

  const activeProduct =
    products.find((p) => p.slug === activeSlug) ?? products[0]

  const config = useMemo(() => {
    if (!activeProduct) return null
    return (
      SHOWCASE_BY_SLUG[activeProduct.slug] ?? buildFallbackConfig(activeProduct)
    )
  }, [activeProduct])

  const filteredCommands = useMemo(() => {
    if (!config) return []
    const q = query.trim().toLowerCase()
    if (!q) return config.commands
    return config.commands.filter(
      (item) =>
        item.cmd.toLowerCase().includes(q) ||
        item.label.toLowerCase().includes(q) ||
        item.meta.toLowerCase().includes(q)
    )
  }, [config, query])

  if (!activeProduct || !config) return null

  const isToggledB = Boolean(toggleState[activeProduct.slug])
  const activeToggleText = isToggledB ? config.toggleB : config.toggleA
  const currentFeedback =
    feedbackBySlug[activeProduct.slug] ?? config.initialFeedback
  const isReleaseLink = activeProduct.download_url.includes("/releases")
  const quickCommand = activeProduct.github_repo
    ? isReleaseLink
      ? `gh release download --repo ${activeProduct.github_repo}`
      : `git clone https://github.com/${activeProduct.github_repo}.git`
    : `open ${activeProduct.download_url}`

  async function handleCopyQuickCommand() {
    try {
      await navigator.clipboard.writeText(quickCommand)
      setCopiedSlug(activeProduct.slug)
      window.setTimeout(() => {
        setCopiedSlug((prev) => (prev === activeProduct.slug ? null : prev))
      }, 2000)
    } catch {
      // 忽略剪贴板权限拒绝
    }
  }

  const rustMb = (17.0 * toolCount).toFixed(1)
  const electronMb = Math.round(215 * toolCount)
  const rustPercent = Math.max(8, Math.round((17 / 215) * 100))

  function handleSwitchProduct(slug: string) {
    setInternalSlug(slug)
    onSelectSlug?.(slug)
    setQuery("")
    setApprovalPending(false)
  }

  function handleRunCommand(item: InteractiveCommand) {
    setFeedbackBySlug((prev) => ({
      ...prev,
      [activeProduct.slug]: `[${activeToggleText}] ${item.response}`,
    }))
    setApprovalPending(Boolean(item.triggersApproval))
  }

  return (
    <div className="space-y-6">
      {/* 固定两行结构：第一行作品 Tab 条，第二行「查看完整说明与版本日志 →」永远独立占行 */}
      <div className="flex flex-col items-start gap-3">
        <div
          role="tablist"
          aria-label="作品切换"
          className="inline-flex flex-wrap items-center gap-1 rounded-[10px] bg-[#efe9de] p-1 border border-[#e6dfd8]"
        >
          {products.map((product) => {
            const isSelected = product.slug === activeProduct.slug
            return (
              <button
                key={product.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => handleSwitchProduct(product.slug)}
                className={`relative px-3.5 py-2 rounded-[8px] text-[13px] font-medium transition-colors ${
                  isSelected
                    ? "text-[#141413]"
                    : "text-[#6c6a64] hover:text-[#141413]"
                }`}
              >
                {isSelected && (
                  <motion.span
                    layoutId={reducedMotion ? undefined : "active-window-tab"}
                    transition={SPRING_PRECISION}
                    className="absolute inset-0 rounded-[8px] bg-[#faf9f5] border border-[#e6dfd8]"
                  />
                )}
                <span className="relative z-10 inline-flex items-center gap-2">
                  <span>{product.name}</span>
                  {product.latest_version && (
                    <span className="tabular-mono text-[11px] text-[#6c6a64]">
                      {product.latest_version}
                    </span>
                  )}
                </span>
              </button>
            )
          })}
        </div>

        <Link
          href={`/products/${activeProduct.slug}`}
          className="editorial-link text-sm font-medium"
        >
          查看 {activeProduct.name} 完整说明与版本日志 →
        </Link>
      </div>

      {/* 左右顶部与底部严格等高齐平的 Supabase 风格真实双窗 */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* 左 7 列：随选中作品动态切换的真实交互窗口（撑满整列高度） */}
        <div className="lg:col-span-7 product-ui-window overflow-hidden flex flex-col h-full">
          <div className="px-4 py-3 bg-[#faf9f5] border-b border-[#e6dfd8] flex items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-1.5" aria-hidden="true">
              <span className="h-2.5 w-2.5 rounded-full bg-[#cc785c]" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#dcd5cc]" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#dcd5cc]" />
            </div>
            <span className="tabular-mono text-xs text-[#6c6a64] truncate">
              {config.windowTitle}
            </span>
            <span className="tabular-mono text-[11px] text-[#6c6a64] shrink-0">
              {config.windowBadge}
            </span>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={activeProduct.slug}
              initial={reducedMotion ? false : { opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reducedMotion ? undefined : { opacity: 0, y: -4 }}
              transition={
                reducedMotion
                  ? { duration: 0 }
                  : { duration: 0.18, ease: EXPO_OUT }
              }
              className="p-5 flex-1 flex flex-col gap-3.5"
            >
            {/* 运行模式状态条 */}
            <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 rounded-[8px] bg-[#faf9f5] border border-[#ebe6df] text-xs">
              <span className="tabular-mono caption-upper text-[#6c6a64]">
                {config.engineLabel}
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setToggleState((prev) => ({
                      ...prev,
                      [activeProduct.slug]: !prev[activeProduct.slug],
                    }))
                  }
                  className="press-btn inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[6px] border border-[#e6dfd8] bg-white hover:border-[#cc785c] tabular-mono text-xs text-[#141413]"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-[#24b47e]" />
                  <span>{activeToggleText}</span>
                </button>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[6px] border border-[#e6dfd8] bg-white tabular-mono text-xs text-[#141413]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#cc785c]" />
                  <span>{config.statusBadge}</span>
                </span>
              </div>
            </div>

            {/* 0ms 真实输入过滤栏 */}
            <div className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-[8px] border border-[#e6dfd8] bg-[#faf9f5] focus-within:border-[#cc785c] focus-within:bg-white transition-colors">
              <span className="tabular-mono text-xs font-medium text-[#cc785c]">
                &gt;_
              </span>
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && filteredCommands[0]) {
                    e.preventDefault()
                    handleRunCommand(filteredCommands[0])
                  }
                }}
                placeholder={config.placeholder}
                aria-label={`${activeProduct.name} 交互过滤输入框`}
                className="w-full bg-transparent text-sm text-[#141413] placeholder:text-[#8e8b82] focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  className="shrink-0 whitespace-nowrap tabular-mono text-[11px] text-[#6c6a64] hover:text-[#141413]"
                >
                  清除
                </button>
              )}
            </div>

            {/* 指令列表 */}
            <div className="space-y-1">
              {filteredCommands.length === 0 ? (
                <div className="py-5 text-center text-xs text-[#6c6a64]">
                  无匹配指令，清空关键词查看全部功能
                </div>
              ) : (
                filteredCommands.map((item, idx) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleRunCommand(item)}
                    className={`press-btn w-full flex items-center justify-between gap-3 rounded-[8px] px-3 py-2.5 text-left ${
                      idx === 0
                        ? "bg-[#e8e0d2] text-[#141413]"
                        : "hover:bg-[#faf9f5] text-[#252523]"
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="tabular-mono text-[11px] uppercase px-1.5 py-0.5 rounded-[4px] bg-[#181715] text-[#faf9f5] shrink-0">
                        {item.cmd}
                      </span>
                      <span className="text-sm font-medium truncate">
                        {item.label}
                      </span>
                    </div>
                    <span className="tabular-mono text-[11px] text-[#6c6a64] hidden sm:inline shrink-0">
                      {item.meta}
                    </span>
                  </button>
                ))
              )}
            </div>

            {/* 实时执行回显控制台（自适应填满剩余空间，保证左右双窗严格等高） */}
            <div className="mt-auto flex-1 min-h-[92px] flex flex-col justify-between px-4 py-3 rounded-[8px] bg-[#f5f0e8] border border-[#ebe6df] space-y-2.5">
              <div className="flex items-center justify-between gap-2 text-[10px] tabular-mono text-[#8e8b82]">
                <span>OUTPUT · LIVE SIMULATION</span>
                <span>{activeToggleText}</span>
              </div>

              <div className="space-y-2">
                <div className="tabular-mono text-xs text-[#252523] leading-relaxed">
                  {currentFeedback}
                </div>
                {approvalPending && activeProduct.slug === "cmdb-ai" && (
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setApprovalPending(false)
                        setFeedbackBySlug((prev) => ({
                          ...prev,
                          [activeProduct.slug]:
                            "HITL 审批已拒绝：核心设备重启变更已安全中止并写入审计日志。",
                        }))
                      }}
                      className="press-btn px-2.5 py-1 rounded-[6px] bg-[#181715] text-[#faf9f5] text-[11px] tabular-mono"
                    >
                      拒绝变更
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setApprovalPending(false)
                        setFeedbackBySlug((prev) => ({
                          ...prev,
                          [activeProduct.slug]:
                            "HITL 审批通过（演示模式）：已记录审批人签名并下发变更任务。",
                        }))
                      }}
                      className="press-btn px-2.5 py-1 rounded-[6px] border border-[#e6dfd8] bg-white text-[#141413] text-[11px] tabular-mono"
                    >
                      模拟批准
                    </button>
                  </div>
                )}
              </div>
            </div>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* 右 5 列：与左侧严格等高对齐的工程洞察窗 + 项目概览直链卡 */}
        <div className="lg:col-span-5 flex flex-col gap-5 h-full">
          {/* 右上窗：随当前选中项目动态切换（ZephBar 显示内存滑块，其余项目显示工程指标） */}
          <div className="product-ui-window overflow-hidden">
            <div className="px-4 py-3 bg-[#faf9f5] border-b border-[#e6dfd8] flex items-center justify-between gap-2">
              <span className="tabular-mono text-xs text-[#141413]">
                {config.inspectorTitle}
              </span>
              <span className="tabular-mono text-xs text-[#cc785c]">
                {config.showMemorySlider
                  ? `同时开启 ${toolCount} 款工具`
                  : config.inspectorBadge}
              </span>
            </div>

            <div className="p-5">
              {config.showMemorySlider ? (
                <div className="space-y-4">
                  <input
                    type="range"
                    min={1}
                    max={10}
                    value={toolCount}
                    onChange={(e) => setToolCount(Number(e.target.value))}
                    aria-label="同时开启工具数量"
                    className="warm-range w-full"
                  />

                  <div className="space-y-3 tabular-mono text-xs">
                    <div>
                      <div className="flex justify-between mb-1.5">
                        <span className="text-[#141413]">
                          Rust + Win32 原生 (≤ 17 MB)
                        </span>
                        <span className="text-[#cc785c] font-medium">
                          {rustMb} MB
                        </span>
                      </div>
                      <div className="h-[7px] w-full rounded-full bg-[#efe9de] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#cc785c] transition-[width] duration-150"
                          style={{ width: `${rustPercent}%` }}
                        />
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between mb-1.5 text-[#6c6a64]">
                        <span>常规 Electron 桌面端</span>
                        <span>{electronMb} MB</span>
                      </div>
                      <div className="h-[7px] w-full rounded-full bg-[#efe9de] overflow-hidden">
                        <div className="h-full w-full rounded-full bg-[#cfc6b9]" />
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <dl className="divide-y divide-[#ebe6df] text-xs">
                  {config.inspectorMetrics.map((m) => (
                    <div
                      key={m.label}
                      className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                    >
                      <dt className="text-[#6c6a64]">{m.label}</dt>
                      <dd
                        className={`tabular-mono text-right ${
                          m.accent
                            ? "text-[#cc785c] font-medium"
                            : "text-[#141413]"
                        }`}
                      >
                        {m.value}
                      </dd>
                    </div>
                  ))}
                </dl>
              )}
            </div>
          </div>

          {/* 右下窗：一键复制快启命令 + 元数据直链（不再重复 Band 2 简介） */}
          <div className="product-ui-window overflow-hidden flex-1 flex flex-col">
            <div className="px-4 py-3 bg-[#faf9f5] border-b border-[#e6dfd8] flex items-center justify-between gap-2 shrink-0">
              <span className="tabular-mono text-xs text-[#141413] truncate">
                Quick Start · {activeProduct.github_repo || activeProduct.name}
              </span>
              <span className="inline-flex items-center gap-1.5 tabular-mono text-[11px] text-[#24b47e] shrink-0">
                <span className="h-1.5 w-1.5 rounded-full bg-[#24b47e]" />
                {!activeProduct.github_repo && activeProduct.ms_store_url
                  ? "MICROSOFT STORE"
                  : "MIT / OPEN"}
              </span>
            </div>

            <div className="p-5 flex-1 flex flex-col justify-between gap-4 text-xs">
              {/* 一键复制快启命令盒（纯微软商店产品显示商店分发说明） */}
              {!activeProduct.github_repo && activeProduct.ms_store_url ? (
                <div className="rounded-[8px] border border-[#ebe6df] bg-[#faf9f5] px-4 py-3.5 space-y-1.5">
                  <div className="tabular-mono text-[11px] text-[#6c6a64]">
                    MICROSOFT STORE · OFFICIAL RELEASE
                  </div>
                  <p className="text-[12.5px] leading-relaxed text-[#252523]">
                    通过微软应用商店官方通道安装与自动更新，支持基础版免费使用与 Pro 进阶功能。
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-[11px] tabular-mono text-[#6c6a64]">
                    <span>{isReleaseLink ? "CLI DOWNLOAD" : "CLONE REPO"}</span>
                    <button
                      type="button"
                      onClick={handleCopyQuickCommand}
                      className="editorial-link text-[11px]"
                    >
                      {copiedSlug === activeProduct.slug ? "已复制 ✓" : "复制命令"}
                    </button>
                  </div>
                  <div className="px-3 py-2.5 rounded-[8px] bg-[#181715] text-[#faf9f5] tabular-mono text-[11.5px] overflow-x-auto whitespace-nowrap border border-[#2e2c28]">
                    <span className="text-[#cc785c] mr-1.5">$</span>
                    <span>{quickCommand}</span>
                  </div>
                </div>
              )}

              <div className="space-y-3">
                <div className="pt-3 border-t border-[#ebe6df] space-y-2 tabular-mono text-[#6c6a64]">
                  <div className="flex justify-between gap-2">
                    <span>VERSION</span>
                    <span className="text-[#141413]">
                      {activeProduct.latest_version || activeProduct.status}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span>STACK / OS</span>
                    <span className="text-[#141413] text-right">
                      {activeProduct.platforms.join(" · ") || "Open Source"}
                    </span>
                  </div>
                </div>

                <div className="pt-1 flex flex-wrap items-center gap-2.5">
                  {activeProduct.ms_store_url && (
                    <a
                      href={activeProduct.ms_store_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`press-btn h-10 px-4 rounded-[8px] inline-flex items-center gap-2 text-[13px] font-medium ${
                        activeProduct.download_url
                          ? "bg-[#181715] hover:bg-[#2a2825] text-[#faf9f5]"
                          : "bg-[#cc785c] hover:bg-[#a9583e] text-white"
                      }`}
                    >
                      <MicrosoftStoreIcon size={15} />
                      <span>微软商店安装</span>
                      <span aria-hidden="true">↗</span>
                    </a>
                  )}
                  {activeProduct.download_url && (
                    <a
                      href={activeProduct.download_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="press-btn h-10 px-4 rounded-[8px] bg-[#cc785c] hover:bg-[#a9583e] text-white inline-flex items-center gap-1.5 text-[13px] font-medium"
                    >
                      <span>
                        {isReleaseLink ? "GitHub Releases 下载" : "前往 GitHub 仓库"}
                      </span>
                      <span aria-hidden="true">↗</span>
                    </a>
                  )}
                  {activeProduct.site_enabled && (
                    <a
                      href={getProductSiteUrl(activeProduct.slug)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="press-btn h-10 px-4 rounded-[8px] border border-[#181715] bg-[#faf9f5] hover:bg-[#181715] text-[#141413] hover:text-[#faf9f5] inline-flex items-center gap-1 text-[13px] font-medium transition-colors"
                    >
                      <span>独立官网</span>
                      <span aria-hidden="true">↗</span>
                    </a>
                  )}
                  <Link
                    href={`/products/${activeProduct.slug}`}
                    className="press-btn h-10 px-4 rounded-[8px] border border-[#e6dfd8] bg-[#faf9f5] hover:bg-[#f5f0e8] text-[#141413] inline-flex items-center text-[13px] font-medium"
                  >
                    查看详情
                  </Link>
                  {activeProduct.pricing_enabled && (
                    <Link
                      href={`/products/${activeProduct.slug}/pricing`}
                      className="press-btn h-10 px-4 rounded-[8px] bg-[#181715] hover:bg-[#2a2825] text-[#faf9f5] inline-flex items-center gap-1.5 text-[13px] font-medium"
                    >
                      <span>定价方案</span>
                      <span aria-hidden="true">→</span>
                    </Link>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
