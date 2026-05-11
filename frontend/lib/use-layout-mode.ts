/**
 * useLayoutMode — 后台布局宽度模式
 * 'wide'  : 固定最大宽度（原来的行为，适合内容聚焦）
 * 'full'  : 全屏宽度（充分利用大屏幕）
 * 持久化到 localStorage key: 'viblog-layout-mode'
 */
'use client'

import { useState, useEffect, useCallback } from 'react'

export type LayoutMode = 'wide' | 'full'

const STORAGE_KEY = 'viblog-layout-mode'
const DEFAULT_MODE: LayoutMode = 'full'

export function useLayoutMode() {
  const [mode, setModeState] = useState<LayoutMode | null>(null)

  // hydration 后从 localStorage 读取
  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY) as LayoutMode | null
    setModeState(saved === 'wide' || saved === 'full' ? saved : DEFAULT_MODE)
  }, [])

  const setMode = useCallback((m: LayoutMode) => {
    setModeState(m)
    localStorage.setItem(STORAGE_KEY, m)
  }, [])

  const toggle = useCallback(() => {
    setModeState((prev) => {
      const next: LayoutMode = prev === 'full' ? 'wide' : 'full'
      localStorage.setItem(STORAGE_KEY, next)
      return next
    })
  }, [])

  return {
    mode: mode ?? DEFAULT_MODE,   // SSR 时默认返回 DEFAULT_MODE
    mounted: mode !== null,        // hydration 完成标志
    setMode,
    toggle,
    isFull: (mode ?? DEFAULT_MODE) === 'full',
    isWide: (mode ?? DEFAULT_MODE) === 'wide',
  }
}
