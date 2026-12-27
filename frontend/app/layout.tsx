/**
 * AnqWorks 全局根布局与字体加载（严格对齐 frontend/DESIGN.md v2.0.0）
 *
 * 字体体系：
 * - 展示级衬线体：Cormorant Garamond + Noto Serif SC（400 细字重 + 负字距，严禁加粗）
 * - 界面无衬线体：Inter + 系统原生黑体回退
 * - 等宽技术字：JetBrains Mono（用于内存/体积/延迟/代码窗/SHA-256）
 */
import type { Metadata } from "next"
import {
  Cormorant_Garamond,
  Inter,
  JetBrains_Mono,
  Noto_Serif_SC,
} from "next/font/google"

import { cn } from "@/lib/utils"
import "./globals.css"

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-cormorant",
  display: "swap",
})

const notoSerifSC = Noto_Serif_SC({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-noto-serif-sc",
  display: "swap",
})

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-inter",
  display: "swap",
})

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-jetbrains-mono",
  display: "swap",
})

export const metadata: Metadata = {
  metadataBase: new URL("https://anqworks.cc"),
  title: {
    default: "AnqWorks — 克制、轻快的原生桌面工具与个人作品集",
    template: "%s · AnqWorks",
  },
  description:
    "独立开发者 lijianqiao 的个人网站、自研原生桌面工具（ZephBar、lolPing-rust）与网络自动化作品归档。",
  openGraph: {
    title: "AnqWorks — 克制、轻快的原生桌面工具与个人作品集",
    description:
      "用 Rust、Python 与现代 Web 构建低内存、零冗余的原生桌面效率工具，全部发行版直链 GitHub Releases。",
    url: "https://anqworks.cc",
    type: "website",
    locale: "zh_CN",
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="zh-CN"
      className={cn(
        "antialiased",
        cormorant.variable,
        notoSerifSC.variable,
        inter.variable,
        jetbrainsMono.variable
      )}
    >
      <body className="min-h-screen bg-[#faf9f5] text-[#141413] font-sans">
        {children}
      </body>
    </html>
  )
}
