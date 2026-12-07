import type { NextConfig } from "next"

// 同源反代目标地址：仅服务端读取，绝不暴露给浏览器（不加 NEXT_PUBLIC_）
const backendUrl = (process.env.BACKEND_URL ?? "http://127.0.0.1:8080").replace(
  /\/+$/,
  ""
)

const nextConfig: NextConfig = {
  // 便于后续 Google Cloud Run 最小化容器部署
  output: "standalone",
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: `${backendUrl}/api/:path*`,
      },
    ]
  },
}

export default nextConfig
