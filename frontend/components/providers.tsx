'use client'

/**
 * React Query Provider + Toast Provider
 * 包裹整个应用，提供全局状态
 */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Toaster } from 'react-hot-toast'
import { useState } from 'react'

export function Providers({ children }: { children: React.ReactNode }) {
  // 每个用户会话创建一个 QueryClient 实例
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 60 * 1000,        // 数据 1 分钟内不重新请求
            retry: 1,                     // 失败重试 1 次
            refetchOnWindowFocus: false,  // 切换窗口不重新请求
          },
          mutations: {
            // 全局 mutation 错误处理（在具体组件中可以覆盖）
          },
        },
      })
  )

  return (
    <QueryClientProvider client={queryClient}>
      {children}
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 3000,
          style: {
            background: '#363636',
            color: '#fff',
          },
          success: { duration: 2000 },
          error: { duration: 4000 },
        }}
      />
    </QueryClientProvider>
  )
}
