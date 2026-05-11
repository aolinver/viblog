/**
 * 暗色模式 Provider
 * 在根布局中使用，读取用户偏好并设置 document.documentElement.classList
 * 注意：前台暗色切换按钮已移至 Navbar 组件
 */
'use client'

import { useEffect, useState } from 'react'

export function DarkModeProvider({ children }: { children: React.ReactNode }) {
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
    const saved = localStorage.getItem('viblog-dark-mode')
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
    const dark = saved !== null ? saved === 'true' : prefersDark
    document.documentElement.classList.toggle('dark', dark)
  }, [])

  // 服务端渲染时直接返回 children，避免 hydration 不匹配
  if (!mounted) {
    return <>{children}</>
  }

  return <>{children}</>
}
