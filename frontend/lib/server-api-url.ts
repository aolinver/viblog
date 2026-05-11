/**
 * 获取服务端 API 基础地址
 *
 * 在 Docker 容器内：SSR 使用内部网络地址（INTERNAL_API_URL）
 * 本地开发：使用 NEXT_PUBLIC_API_URL 或 fallback
 *
 * 注意：此函数只在 Server Component / Route Handler 中调用。
 * 客户端代码请直接用 NEXT_PUBLIC_API_URL。
 */
export function getServerApiUrl(): string {
  return (
    process.env.INTERNAL_API_URL ||
    process.env.NEXT_PUBLIC_API_URL ||
    'http://localhost:8080'
  )
}
