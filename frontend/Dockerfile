# ============================================================
# Viblog 前端 Dockerfile
#
# 学习要点 - Next.js 生产构建：
#   阶段1 (deps)    ：安装 npm 依赖（利用层缓存）
#   阶段2 (builder) ：运行 next build 生成静态产物
#   阶段3 (runner)  ：仅运行 Next.js standalone 产物，体积最小
#
# Next.js output: standalone 模式会把所有运行时文件打包到
# .next/standalone 目录，不需要 node_modules！
# ============================================================

# ─── 阶段 1：依赖安装 ───────────────────────────────────────
FROM node:20-alpine AS deps

# 安装 libc 兼容层（某些 npm 包需要）
RUN apk add --no-cache libc6-compat

WORKDIR /app

# 先复制 package 文件，利用 Docker 层缓存
# 只要 package*.json 不变，npm ci 的结果层就会被复用
COPY package.json package-lock.json* ./

# npm ci：比 npm install 更快、更确定性（锁定版本）
RUN npm ci

# ─── 阶段 2：项目构建 ───────────────────────────────────────
FROM node:20-alpine AS builder

WORKDIR /app

# 从依赖阶段复制 node_modules
COPY --from=deps /app/node_modules ./node_modules
# 复制全部源码
COPY . .

# 设置 Next.js 构建时环境变量
# NEXT_TELEMETRY_DISABLED=1：禁用 Next.js 遥测（隐私+速度）
ENV NEXT_TELEMETRY_DISABLED=1

# 接收来自 docker-compose build.args 的 API 地址
# 默认值 http://localhost:8090（宿主机访问 Docker 后端的端口）
# 注意：NEXT_PUBLIC_ 变量在 build 时被内联进 JS bundle，运行时无法更改
ARG NEXT_PUBLIC_API_URL=http://localhost:8090
ENV NEXT_PUBLIC_API_URL=${NEXT_PUBLIC_API_URL}

# 运行生产构建
# 这会生成 .next/standalone 目录（需要 next.config.js 中配置 output: 'standalone'）
RUN npm run build

# ─── 阶段 3：运行阶段 ───────────────────────────────────────
FROM node:20-alpine AS runner

WORKDIR /app

# 设置生产环境
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV TZ=Asia/Shanghai

# 创建非 root 用户
RUN addgroup --system --gid 1001 nodejs && \
    adduser --system --uid 1001 nextjs

# 复制 Next.js standalone 产物
# standalone 模式已包含运行所需的最小 node_modules
COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

# 切换到非 root 用户
USER nextjs

# 声明端口
EXPOSE 3000

# PORT 环境变量供 Next.js 使用
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

# 健康检查
HEALTHCHECK --interval=30s --timeout=10s --start-period=60s --retries=3 \
    CMD wget -qO- http://localhost:3000/ || exit 1

# 启动 Next.js standalone server
CMD ["node", "server.js"]
