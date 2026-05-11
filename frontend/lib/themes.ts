/**
 * 博客主题定义
 * 每个主题包含 light（浅色）和 dark（暗色）两套 CSS 变量
 */

export interface ThemeColors {
  /** 页面背景 */
  background: string
  /** 主要文字颜色 */
  foreground: string
  /** 次要背景（卡片、侧边栏等） */
  surface: string
  /** 边框颜色 */
  border: string
  /** 强调色（按钮、链接、高亮） */
  primary: string
  /** 强调色悬浮状态 */
  primaryHover: string
  /** 强调色文字（在强调色背景上） */
  primaryForeground: string
  /** 次要文字颜色（描述、时间等） */
  muted: string
  /** 次要背景 */
  mutedBg: string
}

export interface Theme {
  id: string
  name: string
  description: string
  author: string
  version: string
  /** 主题预览主色（用于列表中的色块预览） */
  previewColor: string
  /** 是否为内置主题（内置主题不可卸载） */
  builtin: boolean
  light: ThemeColors
  dark: ThemeColors
}

// =====================================================
// 内置主题列表
// =====================================================

export const BUILTIN_THEMES: Theme[] = [
  {
    id: 'default',
    name: '清雅默认',
    description: '简洁清爽的默认主题，适合大多数场景。蓝色调强调色，干净的灰白配色。',
    author: 'Viblog Team',
    version: '1.0.0',
    previewColor: '#2563eb',
    builtin: true,
    light: {
      background: '#ffffff',
      foreground: '#171717',
      surface: '#f9fafb',
      border: '#e5e7eb',
      primary: '#2563eb',
      primaryHover: '#1d4ed8',
      primaryForeground: '#ffffff',
      muted: '#6b7280',
      mutedBg: '#f3f4f6',
    },
    dark: {
      background: '#111113',
      foreground: '#e8e8ea',
      surface: '#1c1c1f',
      border: '#2e2e32',
      primary: '#3b82f6',
      primaryHover: '#60a5fa',
      primaryForeground: '#ffffff',
      muted: '#71717a',
      mutedBg: '#27272a',
    },
  },
  {
    id: 'ocean',
    name: '深海蓝调',
    description: '以深邃的海洋蓝为主色调，宁静而有深度，适合技术博客。',
    author: 'Viblog Team',
    version: '1.0.0',
    previewColor: '#0284c7',
    builtin: true,
    light: {
      background: '#f0f9ff',
      foreground: '#0c1a2e',
      surface: '#e0f2fe',
      border: '#bae6fd',
      primary: '#0284c7',
      primaryHover: '#0369a1',
      primaryForeground: '#ffffff',
      muted: '#64748b',
      mutedBg: '#e0f2fe',
    },
    dark: {
      background: '#0a1628',
      foreground: '#e2f0ff',
      surface: '#0f2240',
      border: '#1e3a5f',
      primary: '#38bdf8',
      primaryHover: '#7dd3fc',
      primaryForeground: '#0a1628',
      muted: '#94a3b8',
      mutedBg: '#0f2240',
    },
  },
  {
    id: 'forest',
    name: '林间绿意',
    description: '自然清新的绿色主题，让阅读变得轻松愉悦，适合生活与自然类博客。',
    author: 'Viblog Team',
    version: '1.0.0',
    previewColor: '#16a34a',
    builtin: true,
    light: {
      background: '#f0fdf4',
      foreground: '#052e16',
      surface: '#dcfce7',
      border: '#bbf7d0',
      primary: '#16a34a',
      primaryHover: '#15803d',
      primaryForeground: '#ffffff',
      muted: '#4b5563',
      mutedBg: '#dcfce7',
    },
    dark: {
      background: '#071a0e',
      foreground: '#d1fae5',
      surface: '#0f2d1a',
      border: '#166534',
      primary: '#4ade80',
      primaryHover: '#86efac',
      primaryForeground: '#052e16',
      muted: '#6b7280',
      mutedBg: '#0f2d1a',
    },
  },
  {
    id: 'rose',
    name: '玫瑰暖意',
    description: '温暖浪漫的玫瑰粉主题，充满活力与热情，适合时尚与生活类博客。',
    author: 'Viblog Team',
    version: '1.0.0',
    previewColor: '#e11d48',
    builtin: true,
    light: {
      background: '#fff1f2',
      foreground: '#1f0a0d',
      surface: '#ffe4e6',
      border: '#fecdd3',
      primary: '#e11d48',
      primaryHover: '#be123c',
      primaryForeground: '#ffffff',
      muted: '#6b7280',
      mutedBg: '#ffe4e6',
    },
    dark: {
      background: '#1a0509',
      foreground: '#ffe4e6',
      surface: '#2d0a12',
      border: '#4c0519',
      primary: '#fb7185',
      primaryHover: '#fda4af',
      primaryForeground: '#1a0509',
      muted: '#a1a1aa',
      mutedBg: '#2d0a12',
    },
  },
  {
    id: 'ink',
    name: '墨韵中式',
    description: '黑白水墨风格，致敬传统文人美学，极简而优雅，适合文学类博客。',
    author: 'Viblog Team',
    version: '1.0.0',
    previewColor: '#292524',
    builtin: true,
    light: {
      background: '#fafaf9',
      foreground: '#1c1917',
      surface: '#f5f5f4',
      border: '#e7e5e4',
      primary: '#292524',
      primaryHover: '#44403c',
      primaryForeground: '#fafaf9',
      muted: '#78716c',
      mutedBg: '#f5f5f4',
    },
    dark: {
      background: '#0c0a09',
      foreground: '#fafaf9',
      surface: '#1c1917',
      border: '#292524',
      primary: '#d6d3d1',
      primaryHover: '#e7e5e4',
      primaryForeground: '#0c0a09',
      muted: '#78716c',
      mutedBg: '#1c1917',
    },
  },
]

/** 根据 ID 查找主题（找不到则返回默认主题） */
export function getThemeById(id: string): Theme {
  return BUILTIN_THEMES.find((t) => t.id === id) ?? BUILTIN_THEMES[0]
}

/** 将主题颜色转为 CSS 变量字符串（注入到 :root 或 .dark） */
export function themeToCSS(colors: ThemeColors): Record<string, string> {
  return {
    '--background': colors.background,
    '--foreground': colors.foreground,
    '--surface': colors.surface,
    '--border': colors.border,
    '--primary': colors.primary,
    '--primary-hover': colors.primaryHover,
    '--primary-fg': colors.primaryForeground,
    '--muted': colors.muted,
    '--muted-bg': colors.mutedBg,
  }
}

/** 将 CSS 变量对象应用到 document.documentElement */
export function applyThemeVars(colors: ThemeColors) {
  const vars = themeToCSS(colors)
  const root = document.documentElement
  Object.entries(vars).forEach(([key, value]) => {
    root.style.setProperty(key, value)
  })
}

// localStorage key
export const THEME_STORAGE_KEY = 'viblog-theme'
export const DARK_MODE_STORAGE_KEY = 'viblog-dark-mode'
