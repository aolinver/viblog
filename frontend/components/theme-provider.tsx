'use client'

/**
 * WordPress 式主题系统 —— ThemeProvider v2
 *
 * 职责：
 * 1. 读取/持久化当前激活主题 ID 和明暗偏好（light / dark / system）
 * 2. 读取/持久化每个主题的自定义选项（Customizer 数据）
 * 3. 通过 Context 向子组件暴露：activeTheme、options、isDark、colorMode、setTheme 等
 * 4. 不再负责注入 CSS 颜色变量（颜色由各主题自己的 CSS/Tailwind 控制）
 *
 * colorMode 三态：
 *   'light'  — 强制浅色
 *   'dark'   — 强制暗色
 *   'system' — 跟随系统（监听 prefers-color-scheme 媒体查询变化）
 */

import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  useMemo,
  useRef,
} from 'react'
import {
  getThemeEntry,
  getAllThemeMetas,
} from '@/lib/theme-registry'
import type { ThemeMeta, ThemeOptions } from '@/lib/theme-types'
import { ACTIVE_THEME_KEY, DARK_MODE_KEY, THEME_OPTIONS_KEY } from '@/lib/theme-types'

// ─────────────────────────────────────────────────────────
// 类型
// ─────────────────────────────────────────────────────────

/** 明暗模式三态 */
export type ColorMode = 'light' | 'dark' | 'system'

interface ThemeContextValue {
  /** 当前激活主题的元数据 */
  activeTheme: ThemeMeta
  /** 所有注册主题元数据 */
  allThemes: ThemeMeta[]
  /** 是否暗色模式（实际渲染结果，system 时由系统决定） */
  isDark: boolean
  /** 明暗模式设置：'light' | 'dark' | 'system' */
  colorMode: ColorMode
  /** 设置明暗模式（三态） */
  setColorMode: (mode: ColorMode) => void
  /** 是否已完成客户端 hydration */
  mounted: boolean
  /** 切换主题（传入主题 ID） */
  setTheme: (id: string) => void
  /** 切换明暗（仅在 light/dark 间循环，legacy 接口保持兼容） */
  toggleDark: () => void
  /** 直接设置明暗（legacy，等价于 setColorMode('light'/'dark')） */
  setDark: (dark: boolean) => void
  /** 获取当前主题的某选项值 */
  getOption: (key: string) => string | boolean | number
  /** 设置当前主题的某选项值 */
  setOption: (key: string, value: string | boolean | number) => void
  /** 获取当前主题所有选项 */
  currentOptions: ThemeOptions

  // ── 以下是兼容旧代码的别名 ──
  /** @deprecated 用 activeTheme 替代 */
  theme: ThemeMeta
  /** @deprecated 用 allThemes 替代 */
  themes: ThemeMeta[]
}

const ThemeContext = createContext<ThemeContextValue | null>(null)

// ─────────────────────────────────────────────────────────
// 工具：把 colorMode 解析为实际布尔暗色值
// ─────────────────────────────────────────────────────────

function resolveIsDark(mode: ColorMode, systemDark: boolean): boolean {
  if (mode === 'dark') return true
  if (mode === 'light') return false
  return systemDark
}

// localStorage key
const COLOR_MODE_KEY = 'viblog-color-mode'

// ─────────────────────────────────────────────────────────
// Provider
// ─────────────────────────────────────────────────────────

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [mounted, setMounted] = useState(false)
  const [activeId, setActiveId] = useState('standard')
  const [colorMode, setColorModeState] = useState<ColorMode>('system')
  const [systemDark, setSystemDark] = useState(false)
  const [allOptions, setAllOptions] = useState<Record<string, ThemeOptions>>({})
  // 保存 matchMedia 引用以便清理
  const mqlRef = useRef<MediaQueryList | null>(null)

  // 客户端 hydration 后初始化
  useEffect(() => {
    const savedTheme = localStorage.getItem(ACTIVE_THEME_KEY) ?? 'standard'

    // 读取 colorMode：兼容旧版（旧版只有 'true'/'false' 字符串）
    const rawMode = localStorage.getItem(COLOR_MODE_KEY)
    const rawDark = localStorage.getItem(DARK_MODE_KEY)
    let initMode: ColorMode = 'system'
    if (rawMode === 'light' || rawMode === 'dark' || rawMode === 'system') {
      initMode = rawMode
    } else if (rawDark === 'true') {
      initMode = 'dark'
    } else if (rawDark === 'false') {
      initMode = 'light'
    }

    // 读取主题选项
    try {
      const savedOptions = JSON.parse(
        localStorage.getItem(THEME_OPTIONS_KEY) ?? '{}'
      ) as Record<string, ThemeOptions>
      setAllOptions(savedOptions)
    } catch {
      setAllOptions({})
    }

    // 获取当前系统主题
    const mql = window.matchMedia('(prefers-color-scheme: dark)')
    mqlRef.current = mql
    const sysDark = mql.matches
    setSystemDark(sysDark)

    // 监听系统主题变化
    const handleChange = (e: MediaQueryListEvent) => {
      setSystemDark(e.matches)
      // 只有在 system 模式下才自动更新 dark class
      setColorModeState((current) => {
        if (current === 'system') {
          document.documentElement.classList.toggle('dark', e.matches)
        }
        return current
      })
    }
    mql.addEventListener('change', handleChange)

    setActiveId(savedTheme)
    setColorModeState(initMode)

    // 应用初始 dark class
    const dark = resolveIsDark(initMode, sysDark)
    document.documentElement.classList.toggle('dark', dark)
    document.documentElement.setAttribute('data-theme', savedTheme)

    setMounted(true)

    return () => {
      mql.removeEventListener('change', handleChange)
    }
  }, [])

  // colorMode 变化时更新 dark class
  useEffect(() => {
    if (!mounted) return
    const dark = resolveIsDark(colorMode, systemDark)
    document.documentElement.classList.toggle('dark', dark)
  }, [colorMode, systemDark, mounted])

  // 设置 colorMode（三态）
  const setColorMode = useCallback((mode: ColorMode) => {
    setColorModeState(mode)
    localStorage.setItem(COLOR_MODE_KEY, mode)
    // 同步旧 key（兼容性）
    if (mode !== 'system') {
      localStorage.setItem(DARK_MODE_KEY, mode === 'dark' ? 'true' : 'false')
    } else {
      localStorage.removeItem(DARK_MODE_KEY)
    }
  }, [])

  // 切换主题
  const setTheme = useCallback((id: string) => {
    setActiveId(id)
    localStorage.setItem(ACTIVE_THEME_KEY, id)
    document.documentElement.setAttribute('data-theme', id)
  }, [])

  // legacy toggleDark：在 light/dark 间切换（若当前是 system，以实际值为基础）
  const toggleDark = useCallback(() => {
    setColorModeState((prev) => {
      const currentDark = resolveIsDark(prev, systemDark)
      const next: ColorMode = currentDark ? 'light' : 'dark'
      localStorage.setItem(COLOR_MODE_KEY, next)
      localStorage.setItem(DARK_MODE_KEY, next === 'dark' ? 'true' : 'false')
      return next
    })
  }, [systemDark])

  // legacy setDark
  const setDark = useCallback((dark: boolean) => {
    const mode: ColorMode = dark ? 'dark' : 'light'
    setColorModeState(mode)
    localStorage.setItem(COLOR_MODE_KEY, mode)
    localStorage.setItem(DARK_MODE_KEY, dark ? 'true' : 'false')
  }, [])

  // 当前主题选项（带默认值回填）
  const currentOptions = useMemo<ThemeOptions>(() => {
    const entry = getThemeEntry(activeId)
    const defaults: ThemeOptions = {}
    entry.meta.options?.forEach((opt) => {
      defaults[opt.key] = opt.default
    })
    return { ...defaults, ...(allOptions[activeId] ?? {}) }
  }, [activeId, allOptions])

  const getOption = useCallback(
    (key: string): string | boolean | number => {
      return currentOptions[key] ?? ''
    },
    [currentOptions]
  )

  const setOption = useCallback(
    (key: string, value: string | boolean | number) => {
      setAllOptions((prev) => {
        const next = {
          ...prev,
          [activeId]: { ...(prev[activeId] ?? {}), [key]: value },
        }
        localStorage.setItem(THEME_OPTIONS_KEY, JSON.stringify(next))
        return next
      })
    },
    [activeId]
  )

  const isDark = resolveIsDark(colorMode, systemDark)
  const activeTheme = getThemeEntry(activeId).meta
  const allThemes = getAllThemeMetas()

  const value: ThemeContextValue = {
    activeTheme,
    allThemes,
    isDark,
    colorMode,
    setColorMode,
    mounted,
    setTheme,
    toggleDark,
    setDark,
    getOption,
    setOption,
    currentOptions,
    // 兼容别名
    theme: activeTheme,
    themes: allThemes,
  }

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  )
}

// ─────────────────────────────────────────────────────────
// Hook
// ─────────────────────────────────────────────────────────

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext)
  if (!ctx) throw new Error('useTheme must be used within <ThemeProvider>')
  return ctx
}
