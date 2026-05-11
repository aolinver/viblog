'use client'

/**
 * 明暗模式三态切换组件
 * 三个选项：浅色 / 暗色 / 跟随系统
 *
 * 使用方式（嵌入在 dropdown 里）：
 *   <ColorModeSwitcher />
 *
 * 独立图标按钮（循环切换）：
 *   <ColorModeIconButton />
 */

import { Sun, Moon, Monitor } from 'lucide-react'
import { useTheme } from '@/components/theme-provider'
import type { ColorMode } from '@/components/theme-provider'

// ──────────────────────────────────────────────────────────
// 三态选项配置
// ──────────────────────────────────────────────────────────

const COLOR_MODES: { mode: ColorMode; label: string; icon: React.ReactNode }[] = [
  { mode: 'light',  label: '浅色', icon: <Sun  className="w-3.5 h-3.5" /> },
  { mode: 'dark',   label: '暗色', icon: <Moon className="w-3.5 h-3.5" /> },
  { mode: 'system', label: '跟随系统', icon: <Monitor className="w-3.5 h-3.5" /> },
]

// ──────────────────────────────────────────────────────────
// 行内三格切换条（嵌入下拉面板中使用）
// ──────────────────────────────────────────────────────────

export function ColorModeSwitcher() {
  const { colorMode, setColorMode, mounted } = useTheme()

  if (!mounted) return null

  return (
    <div className="flex rounded-lg overflow-hidden border border-gray-200 dark:border-neutral-700 bg-gray-100 dark:bg-neutral-800 p-0.5 gap-0.5">
      {COLOR_MODES.map(({ mode, label, icon }) => {
        const active = colorMode === mode
        return (
          <button
            key={mode}
            onClick={() => setColorMode(mode)}
            title={label}
            className={`flex-1 flex items-center justify-center gap-1 py-1.5 rounded-md text-xs font-medium transition-all duration-150
              ${active
                ? 'bg-white dark:bg-neutral-600 text-gray-900 dark:text-gray-100 shadow-sm'
                : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
              }`}
          >
            {icon}
            <span className="hidden sm:inline">{label}</span>
          </button>
        )
      })}
    </div>
  )
}

// ──────────────────────────────────────────────────────────
// 图标按钮（点击循环：light → dark → system → light）
// ──────────────────────────────────────────────────────────

const CYCLE_ORDER: ColorMode[] = ['light', 'dark', 'system']

function getNextMode(current: ColorMode): ColorMode {
  const idx = CYCLE_ORDER.indexOf(current)
  return CYCLE_ORDER[(idx + 1) % CYCLE_ORDER.length]
}

const MODE_ICON: Record<ColorMode, React.ReactNode> = {
  light:  <Sun     size={18} />,
  dark:   <Moon    size={18} />,
  system: <Monitor size={18} />,
}

const MODE_TITLE: Record<ColorMode, string> = {
  light:  '当前：浅色 — 点击切换为暗色',
  dark:   '当前：暗色 — 点击切换为跟随系统',
  system: '当前：跟随系统 — 点击切换为浅色',
}

interface ColorModeIconButtonProps {
  className?: string
}

export function ColorModeIconButton({ className = '' }: ColorModeIconButtonProps) {
  const { colorMode, setColorMode, mounted } = useTheme()

  if (!mounted) return null

  return (
    <button
      onClick={() => setColorMode(getNextMode(colorMode))}
      title={MODE_TITLE[colorMode]}
      className={className}
    >
      {MODE_ICON[colorMode]}
    </button>
  )
}
