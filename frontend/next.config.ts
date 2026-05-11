// ============================================================
// Next.js 配置文件
//
// 学习要点：
//   output: 'standalone' - 生产 Docker 构建必须启用
//     Next.js 会将所有运行时依赖打包到 .next/standalone
//     这样 Docker 镜像里不需要完整的 node_modules（节省空间）
// ============================================================

import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // standalone 模式：Next.js 将运行所需的最小文件打包
  // 配合 Dockerfile 的 COPY --from=builder .next/standalone 使用
  output: "standalone",

  // 开发模式下允许从 viblog.dev.com 域名访问（Next.js 15+ 默认拦截未知 origin）
  allowedDevOrigins: ["viblog.dev.com", "localhost"],

  // 允许加载外部图片域名（如果你用了 CDN 或外部图片服务，在这里添加）
  images: {
    remotePatterns: [
      {
        protocol: "http",
        hostname: "localhost",
        port: "8091",
        pathname: "/uploads/**",
      },
      {
        protocol: "http",
        hostname: "viblog.dev.com",
        pathname: "/uploads/**",
      },
    ],
  },

  // API 代理重写（开发模式下避免 CORS 问题）
  // 直连后端：使用 INTERNAL_API_URL（SSR）或 127.0.0.1（客户端）
  async rewrites() {
    return [
      {
        // 所有 /api/* 请求转发到 Go 后端
        source: "/api/:path*",
        destination: `${process.env.INTERNAL_API_URL || "http://127.0.0.1:8091"}/api/:path*`,
      },
    ];
  },
};

export default nextConfig;
