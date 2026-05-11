# ============================================================
# Viblog 后端 Dockerfile
#
# 学习要点 - 多阶段构建（Multi-stage Build）：
#   阶段1 (builder)：在完整的 Go 环境中编译出二进制文件
#   阶段2 (runtime)：仅拷贝编译产物到极小的运行时镜像
#   最终镜像不含 Go 工具链，大幅缩减镜像体积（从 ~1GB → ~30MB）
# ============================================================

# ─── 阶段 1：编译阶段 ───────────────────────────────────────
# 使用官方 Go 1.24 镜像作为构建环境
# 注意：本项目 go.mod 指定 go 1.26.1，通过 GOTOOLCHAIN=auto 自动下载
FROM golang:1.24-alpine AS builder

# 安装必要的系统依赖
# git：go mod 下载私有包可能需要
# ca-certificates：HTTPS 请求需要根证书
# tzdata：时区数据（日志时间需要）
RUN apk add --no-cache git ca-certificates tzdata

# 设置工作目录（容器内的工作路径）
WORKDIR /build

# ── 优化层缓存：先复制依赖文件，利用 Docker 层缓存 ──
# 只要 go.mod / go.sum 不变，这一层就不会重新下载依赖
COPY go.mod go.sum ./

    # 设置 Go 模块代理（国内加速），下载所有依赖
    # GOTOOLCHAIN=auto：允许自动下载 go.mod 指定的更高版本工具链
ENV GOPROXY=https://goproxy.cn,direct
ENV GOTOOLCHAIN=auto
RUN go mod download

# 复制全部源码
COPY . .

# 编译 Go 程序
# CGO_ENABLED=0  ：禁用 CGO，生成纯静态二进制（不依赖 libc）
# GOOS=linux     ：目标平台 Linux
# -ldflags="-s -w"：去除调试信息，减小二进制体积约 30%
# -o viblog      ：输出文件名
RUN CGO_ENABLED=0 GOOS=linux GOTOOLCHAIN=auto go build \
    -ldflags="-s -w" \
    -o viblog \
    ./cmd/server/main.go

# ─── 阶段 2：运行阶段 ───────────────────────────────────────
# 使用最小化的 Alpine Linux 镜像（约 5MB）
FROM alpine:3.19

# 安装运行时依赖
# ca-certificates：HTTPS 请求
# tzdata：设置时区（Asia/Shanghai）
# curl：健康检查用
RUN apk add --no-cache ca-certificates tzdata curl

# 设置时区为上海（东八区）
ENV TZ=Asia/Shanghai

# 创建非 root 用户运行应用（安全最佳实践）
# -D：不设置密码  -g：指定用户组  -s：登录 shell
RUN addgroup -g 1001 viblog && \
    adduser -D -u 1001 -G viblog -s /bin/sh viblog

# 设置运行时工作目录
WORKDIR /app

# 从构建阶段复制编译好的二进制文件
COPY --from=builder /build/viblog .

# 复制配置文件（docker 环境会通过环境变量覆盖其中的值）
COPY config.yaml .

# 创建必要的目录并设置权限
RUN mkdir -p logs uploads && \
    chown -R viblog:viblog /app

# 切换到非 root 用户
USER viblog

# 声明容器监听的端口（文档作用，不实际映射）
EXPOSE 8080

# 健康检查：每 30 秒检查一次，超过 10 秒算失败，3 次失败标记不健康
HEALTHCHECK --interval=30s --timeout=10s --start-period=40s --retries=3 \
    CMD curl -f http://localhost:8080/health || exit 1

# 启动命令
CMD ["./viblog"]
