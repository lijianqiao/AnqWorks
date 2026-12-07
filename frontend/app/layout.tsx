import type { Metadata } from "next"
import { Geist, Geist_Mono, Noto_Sans_SC } from "next/font/google"

import { cn } from "@/lib/utils"
import "./globals.css"

const geist = Geist({
  subsets: ["latin"],
  variable: "--font-geist",
  display: "swap",
})

const geistMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-geist-mono",
  display: "swap",
})

const notoSansSC = Noto_Sans_SC({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  variable: "--font-noto-sc",
  display: "swap",
})

export const metadata: Metadata = {
  title: {
    default: "AnqWorks — 精密桌面工具与个人作品集",
    template: "%s · AnqWorks",
  },
  description:
    "独立开发者 Anq 的个人网站、自研桌面效率工具（ZephBar、KlipVault 等）与开发随笔归档。",
  openGraph: {
    title: "AnqWorks — 精密桌面工具与个人作品集",
    description:
      "用 Rust、Python 与 Next.js 构建轻量、低延迟的桌面效率工具，所有发行版直链 GitHub Releases。",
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
        geist.variable,
        geistMono.variable,
        notoSansSC.variable
      )}
    >
      <body className="min-h-screen bg-[#F5F5F2] text-[#0A5D3A] font-sans">
        {children}
      </body>
    </html>
  )
}
