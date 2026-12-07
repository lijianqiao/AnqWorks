# ==============================================================================
# AnqWorks Next.js 16 (App Router) 前端多阶段生产镜像
#
# 目标：
# 1. 使用 Node 22 Slim + corepack 锁定 pnpm 版本安装依赖并执行 standalone 构建；
# 2. 运行阶段仅保留 `.next/standalone`、`.next/static` 与 `public`，以非 root 用户运行；
# 3. 监听 `HOSTNAME=0.0.0.0` 与 Cloud Run 注入的 `PORT`（默认 8080），
#    运行时通过环境变量 `BACKEND_URL` 将 `/api/*` 反代至 Cloud Run 后端服务。
# ==============================================================================

FROM node:22-slim AS base
ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"
RUN corepack enable

FROM base AS deps
WORKDIR /app
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile

FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
RUN pnpm build

FROM node:22-slim AS runner
WORKDIR /app

ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    HOSTNAME=0.0.0.0 \
    PORT=8080

RUN addgroup --system --gid 1001 nodejs \
    && adduser --system --uid 1001 nextjs

COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs

EXPOSE 8080

CMD ["node", "server.js"]
