'use client'
/**
 * ThemeLoader —— 主题动态加载器
 *
 * 根据 ThemeProvider 中的 activeTheme.id，动态 import 对应主题的布局组件。
 * 类似 WordPress 的模板加载机制（template loader）。
 *
 * 用法示例：
 *   <ThemeLoader
 *     layout="HomeLayout"
 *     data={{ posts, total, tags }}
 *   />
 */

import { useEffect, useState, useCallback } from 'react'
import { useTheme } from '@/components/theme-provider'
import { getThemeEntry } from '@/lib/theme-registry'
import type { ThemeComponents } from '@/lib/theme-types'
import type {
  HomePageData,
  PostPageData,
  ArchivePageData,
  TagsPageData,
  PagePageData,
} from '@/lib/theme-types'

// 页面数据联合类型
type PageData =
  | ({ layout: 'HomeLayout' } & HomePageData)
  | ({ layout: 'PostLayout' } & PostPageData)
  | ({ layout: 'ArchiveLayout' } & ArchivePageData)
  | ({ layout: 'TagsLayout' } & TagsPageData)
  | ({ layout: 'PageLayout' } & PagePageData)

type ThemeLoaderProps = PageData

// ─────────────────────────────────────────────────────────
// 加载状态骨架屏
// ─────────────────────────────────────────────────────────
function ThemeSkeleton() {
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-neutral-950 animate-pulse">
      <div className="h-16 bg-white dark:bg-neutral-900 border-b border-gray-100 dark:border-neutral-800" />
      <div className="max-w-6xl mx-auto px-4 py-10 space-y-4">
        <div className="h-8 bg-gray-200 dark:bg-neutral-800 rounded-lg w-1/3" />
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-48 bg-gray-200 dark:bg-neutral-800 rounded-2xl" />
          ))}
        </div>
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────────────────
// 主组件
// ─────────────────────────────────────────────────────────
export function ThemeLoader(props: ThemeLoaderProps) {
  const { activeTheme, mounted } = useTheme()
  const [components, setComponents] = useState<ThemeComponents | null>(null)
  const [loadingId, setLoadingId] = useState<string>('')

  const loadTheme = useCallback(async (id: string) => {
    if (loadingId === id) return
    setLoadingId(id)
    try {
      const entry = getThemeEntry(id)
      const loaded = await entry.load()
      setComponents(loaded)
    } catch (err) {
      console.error(`[ThemeLoader] 加载主题 "${id}" 失败:`, err)
      // 回退到 standard 主题
      const fallback = getThemeEntry('standard')
      const loaded = await fallback.load()
      setComponents(loaded)
    }
  }, [loadingId])

  useEffect(() => {
    if (mounted) {
      loadTheme(activeTheme.id)
    }
  }, [activeTheme.id, mounted, loadTheme])

  if (!mounted || !components) {
    return <ThemeSkeleton />
  }

  // 根据 layout 名称渲染对应组件
  const { layout, ...data } = props

  switch (layout) {
    case 'HomeLayout': {
      const Layout = components.HomeLayout
      return (
        <>
          {components.Header && <components.Header />}
          <Layout {...(data as HomePageData)} />
          {components.Footer && <components.Footer />}
        </>
      )
    }
    case 'PostLayout': {
      const Layout = components.PostLayout
      return (
        <>
          {components.Header && <components.Header />}
          <Layout {...(data as PostPageData)} />
          {components.Footer && <components.Footer />}
        </>
      )
    }
    case 'ArchiveLayout': {
      const Layout = components.ArchiveLayout
      return (
        <>
          {components.Header && <components.Header />}
          <Layout {...(data as ArchivePageData)} />
          {components.Footer && <components.Footer />}
        </>
      )
    }
    case 'TagsLayout': {
      const Layout = components.TagsLayout
      return (
        <>
          {components.Header && <components.Header />}
          <Layout {...(data as TagsPageData)} />
          {components.Footer && <components.Footer />}
        </>
      )
    }
    case 'PageLayout': {
      const Layout = components.PageLayout
      return (
        <>
          {components.Header && <components.Header />}
          <Layout {...(data as PagePageData)} />
          {components.Footer && <components.Footer />}
        </>
      )
    }
    default:
      return null
  }
}
