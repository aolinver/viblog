'use client'
/**
 * useNavPages —— 获取需要显示在导航/侧边栏的单页列表
 *
 * 只返回 status=published 且 show_in_nav=true 的页面，按 sort 升序排列。
 * 结果会在客户端缓存 5 分钟（页面切换不重复拉取）。
 */

import { useEffect, useState } from 'react'
import { pageAPI } from '@/lib/api'
import type { Page } from '@/lib/api'

let _cache: Page[] | null = null
let _fetchedAt = 0
const CACHE_TTL = 5 * 60 * 1000 // 5 分钟

export function useNavPages() {
  const [pages, setPages] = useState<Page[]>(_cache ?? [])
  const [loading, setLoading] = useState(_cache === null)

  useEffect(() => {
    const now = Date.now()
    if (_cache !== null && now - _fetchedAt < CACHE_TTL) {
      setPages(_cache)
      setLoading(false)
      return
    }

    setLoading(true)
    pageAPI
      .list()
      .then((res) => {
        if (res.code === 0) {
          const nav = (res.data ?? [])
            .filter((p) => p.show_in_nav)
            .sort((a, b) => a.sort - b.sort)
          _cache = nav
          _fetchedAt = Date.now()
          setPages(nav)
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  return { pages, loading }
}
