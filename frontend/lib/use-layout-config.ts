'use client'
/**
 * useLayoutConfig — 读取/保存主题各区域布局配置
 *
 * 从后端 API 获取（持久化到数据库）。
 * 5 分钟内存缓存，避免重复请求。
 */

import { useState, useEffect, useCallback, useRef } from 'react'
import type {
  LayoutConfigMap,
  LayoutArea,
  HomeLayoutConfig,
  PostLayoutConfig,
  ArchiveLayoutConfig,
  FooterLayoutConfig,
} from './theme-types'
import { DEFAULT_LAYOUT_CONFIG } from './theme-types'

type CacheEntry = {
  data: LayoutConfigMap
  ts: number
}

const CACHE_TTL = 5 * 60 * 1000 // 5 分钟

// 全局缓存（跨组件实例共享）
const cache = new Map<string, CacheEntry>()

interface UseLayoutConfigResult {
  config: LayoutConfigMap
  isLoading: boolean
  isError: boolean
  /** 更新单区域配置（仅内存，立即生效） */
  updateArea: (area: LayoutArea, partial: Record<string, unknown>) => void
  /** 保存到后端 */
  save: () => Promise<void>
}

export function useLayoutConfig(themeId: string): UseLayoutConfigResult {
  const [config, setConfig] = useState<LayoutConfigMap>(DEFAULT_LAYOUT_CONFIG)
  const [isLoading, setIsLoading] = useState(true)
  const [isError, setIsError] = useState(false)
  // 用 ref 保存最新 config，避免 save 闭包过期
  const configRef = useRef<LayoutConfigMap>(DEFAULT_LAYOUT_CONFIG)

  // 初始化：从缓存或 API 加载
  useEffect(() => {
    if (!themeId) return

    const cached = cache.get(themeId)
    if (cached && Date.now() - cached.ts < CACHE_TTL) {
      setConfig(cached.data)
      configRef.current = cached.data
      setIsLoading(false)
      return
    }

    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8091'
    fetch(`${apiUrl}/api/public/layouts/${themeId}`)
      .then((r) => r.json())
      .then((res) => {
        if (res.code === 0 && res.data) {
          // 后端返回数组 [{area, config}]，其中 config 是 JSON 字符串
          const merged: LayoutConfigMap = { ...DEFAULT_LAYOUT_CONFIG }
          if (Array.isArray(res.data)) {
            res.data.forEach((row: { area: string; config: string }) => {
              try {
                const parsed = JSON.parse(row.config)
                ;(merged as Record<string, unknown>)[row.area] = parsed
              } catch {
                // 解析失败跳过
              }
            })
          } else if (typeof res.data === 'object') {
            // 兼容：万一后端返回的是 map 结构（未来可能）
            Object.entries(res.data).forEach(([area, cfg]) => {
              if (typeof cfg === 'string') {
                try {
                  ;(merged as Record<string, unknown>)[area] = JSON.parse(cfg)
                } catch {
                  // ignore
                }
              } else {
                ;(merged as Record<string, unknown>)[area] = cfg
              }
            })
          }
          cache.set(themeId, { data: merged, ts: Date.now() })
          setConfig(merged)
          configRef.current = merged
        }
      })
      .catch(() => {
        setIsError(true)
      })
      .finally(() => setIsLoading(false))
  }, [themeId])

  const updateArea = useCallback(
    (area: LayoutArea, partial: Record<string, unknown>) => {
      setConfig((prev) => {
        const next: LayoutConfigMap = {
          ...prev,
          [area]: { ...((prev as Record<string, unknown>)[area] as Record<string, unknown>), ...partial },
        }
        cache.set(themeId, { data: next, ts: Date.now() })
        configRef.current = next
        return next
      })
    },
    [themeId]
  )

  const save = useCallback(async () => {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8091'
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null
    const currentConfig = configRef.current

    // 后端 SaveAllLayouts 期望 map[string]string，每个 value 是 JSON 字符串
    const layouts: Record<string, string> = {}
    ;(Object.keys(currentConfig) as LayoutArea[]).forEach((area) => {
      const areaCfg = (currentConfig as Record<string, unknown>)[area]
      if (areaCfg !== undefined) {
        layouts[area] = JSON.stringify(areaCfg)
      }
    })

    const res = await fetch(`${apiUrl}/api/admin/layouts/${themeId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(layouts),
    })

    if (!res.ok) {
      throw new Error(`保存失败: ${res.status}`)
    }
  }, [themeId])

  return { config, isLoading, isError, updateArea, save }
}
