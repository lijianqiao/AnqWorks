import type { NextConfig } from "next"

const nextConfig: NextConfig = {
  // 便于 Google Cloud Run 最小化容器部署；
  // `/api/*` 同源反代已改由运行期 `app/api/[...path]/route.ts` 动态读取 `BACKEND_URL`
  output: "standalone",
}

export default nextConfig
