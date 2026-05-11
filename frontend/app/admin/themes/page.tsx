/**
 * 后台主题管理页 —— WordPress 式
 * 功能：
 * 1. 主题列表展示（已激活/未激活，支持悬停预览）
 * 2. 一键切换主题
 * 3. 主题「自定义」面板（Customizer），实时修改主题选项
 * 4. 主题详情（标签、作者、支持功能）
 * 5. 安装/卸载（内置主题不可卸载）
 */
'use client'

import { useState } from 'react'
import { useTheme } from '@/components/theme-provider'
import { THEME_REGISTRY } from '@/lib/theme-registry'
import { LayoutEditor } from '@/components/layout-editor'
import type { ThemeMeta, ThemeOptionDef } from '@/lib/theme-types'
import {
  Check,
  Sun,
  Moon,
  Settings2,
  ChevronRight,
  X,
  ExternalLink,
  Tag,
  Trash2,
  Download,
  Sparkles,
  Monitor,
  Palette,
  Info,
  Eye,
  ToggleLeft,
  ToggleRight,
  Type,
  List,
  Hash,
  LayoutTemplate,
} from 'lucide-react'
import toast from 'react-hot-toast'
import Link from 'next/link'

// ─── 工具函数 ──────────────────────────────────────────────
function FeatureBadge({ label, enabled }: { label: string; enabled?: boolean }) {
  if (!enabled) return null
  return (
    <span className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full
                     bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400
                     border border-green-100 dark:border-green-900">
      <Check className="w-2.5 h-2.5" />
      {label}
    </span>
  )
}

// ─── 主题预览缩略图 ────────────────────────────────────────
function ThemeThumbnail({ theme, size = 'md' }: { theme: ThemeMeta; size?: 'sm' | 'md' | 'lg' }) {
  const heights: Record<string, string> = { sm: 'h-28', md: 'h-36', lg: 'h-52' }
  const color = theme.previewColor

  // 根据主题类型生成不同的布局预览
  const isMagazine = theme.tags?.includes('magazine')
  const isMinimal = theme.tags?.includes('minimal')

  return (
    <div className={`${heights[size]} w-full overflow-hidden bg-gray-100 dark:bg-neutral-800 relative`}
      style={{ backgroundColor: color + '08' }}>
      {/* 模拟导航栏 */}
      <div className="h-5 flex items-center px-2 gap-1.5"
        style={{ backgroundColor: isMinimal ? 'white' : (isMagazine ? '#111' : color + '10'), borderBottom: `1px solid ${color}20` }}>
        <div className="w-8 h-2 rounded-full" style={{ backgroundColor: color }} />
        {!isMinimal && (
          <div className="flex gap-1 ml-1">
            {[20, 14, 16].map((w, i) => (
              <div key={i} className="h-1 rounded-full opacity-40" style={{ width: w, backgroundColor: isMagazine ? 'white' : color }} />
            ))}
          </div>
        )}
        {isMinimal && (
          <div className="flex gap-2 ml-auto">
            {[10, 8].map((w, i) => (
              <div key={i} className="h-1 rounded-full" style={{ width: w, backgroundColor: '#ccc' }} />
            ))}
          </div>
        )}
      </div>

      {/* 模拟内容区 */}
      {isMagazine ? (
        // 杂志：大图头条 + 网格
        <div className="p-1.5 space-y-1.5">
          <div className="rounded overflow-hidden" style={{ height: 28, backgroundColor: color + '30' }}>
            <div className="h-full w-full flex items-end p-1">
              <div className="h-1.5 w-16 rounded-full" style={{ backgroundColor: color }} />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-1">
            {[1, 2, 3].map((i) => (
              <div key={i} className="rounded" style={{ height: 22, backgroundColor: color + '15' }}>
                <div className="h-2 w-full rounded-t" style={{ backgroundColor: color + '25' }} />
              </div>
            ))}
          </div>
        </div>
      ) : isMinimal ? (
        // 极简：纯文字列表
        <div className="p-3 space-y-2.5">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="flex items-baseline justify-between border-b border-gray-100 dark:border-neutral-700 pb-2">
              <div className="h-1.5 rounded-full" style={{ width: `${60 + i * 8}%`, backgroundColor: '#444', opacity: 0.3 - i * 0.03 }} />
              <div className="h-1 rounded-full w-10" style={{ backgroundColor: '#999', opacity: 0.2 }} />
            </div>
          ))}
        </div>
      ) : (
        // 标准：主内容+侧边栏
        <div className="p-1.5 flex gap-1.5">
          <div className="flex-1 space-y-1.5">
            <div className="grid grid-cols-2 gap-1">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="rounded-md" style={{ height: 22, backgroundColor: color + '12' }}>
                  <div className="h-1.5 rounded-t-md w-full" style={{ backgroundColor: color + '25' }} />
                </div>
              ))}
            </div>
          </div>
          <div className="w-8 space-y-1">
            <div className="rounded" style={{ height: 18, backgroundColor: color + '20' }} />
            <div className="rounded" style={{ height: 14, backgroundColor: color + '12' }} />
            <div className="rounded" style={{ height: 10, backgroundColor: color + '08' }} />
          </div>
        </div>
      )}

      {/* 主色标记 */}
      <div className="absolute bottom-1.5 right-1.5 w-4 h-4 rounded-full border-2 border-white dark:border-neutral-700 shadow-sm"
        style={{ backgroundColor: color }} />
    </div>
  )
}

// ─── 主题选项编辑器（Customizer） ──────────────────────────
function OptionEditor({ option, value, onChange }: {
  option: ThemeOptionDef
  value: string | boolean | number
  onChange: (val: string | boolean | number) => void
}) {
  const iconMap: Record<string, React.ReactNode> = {
    text: <Type className="w-3.5 h-3.5" />,
    color: <Palette className="w-3.5 h-3.5" />,
    select: <List className="w-3.5 h-3.5" />,
    boolean: <ToggleLeft className="w-3.5 h-3.5" />,
    number: <Hash className="w-3.5 h-3.5" />,
  }

  return (
    <div className="space-y-1.5">
      <label className="flex items-center gap-1.5 text-xs font-medium text-gray-600 dark:text-gray-400">
        {iconMap[option.type]}
        {option.label}
      </label>
      {option.description && (
        <p className="text-xs text-gray-400 dark:text-neutral-600">{option.description}</p>
      )}

      {option.type === 'text' && (
        <input
          type="text"
          value={value as string}
          onChange={(e) => onChange(e.target.value)}
          className="w-full px-3 py-1.5 text-sm rounded-lg border border-gray-200 dark:border-neutral-700
                     bg-white dark:bg-neutral-800 text-gray-800 dark:text-gray-200
                     focus:outline-none focus:ring-1 focus:ring-blue-500"
        />
      )}

      {option.type === 'color' && (
        <div className="flex items-center gap-2">
          <input
            type="color"
            value={value as string}
            onChange={(e) => onChange(e.target.value)}
            className="w-8 h-8 rounded cursor-pointer border border-gray-200 dark:border-neutral-700"
          />
          <input
            type="text"
            value={value as string}
            onChange={(e) => onChange(e.target.value)}
            className="flex-1 px-3 py-1.5 text-sm rounded-lg border border-gray-200 dark:border-neutral-700
                       bg-white dark:bg-neutral-800 text-gray-800 dark:text-gray-200
                       focus:outline-none focus:ring-1 focus:ring-blue-500 font-mono"
          />
        </div>
      )}

      {option.type === 'select' && (
        <select
          value={value as string}
          onChange={(e) => onChange(e.target.value)}
          className="w-full px-3 py-1.5 text-sm rounded-lg border border-gray-200 dark:border-neutral-700
                     bg-white dark:bg-neutral-800 text-gray-800 dark:text-gray-200
                     focus:outline-none focus:ring-1 focus:ring-blue-500"
        >
          {option.options?.map((opt) => (
            <option key={opt.value} value={opt.value}>{opt.label}</option>
          ))}
        </select>
      )}

      {option.type === 'boolean' && (
        <button
          onClick={() => onChange(!(value as boolean))}
          className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors
                      ${value
              ? 'bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-800'
              : 'bg-gray-100 dark:bg-neutral-800 text-gray-600 dark:text-gray-400 border border-gray-200 dark:border-neutral-700'
            }`}
        >
          {value
            ? <ToggleRight className="w-4 h-4" />
            : <ToggleLeft className="w-4 h-4" />
          }
          {value ? '已开启' : '已关闭'}
        </button>
      )}

      {option.type === 'number' && (
        <input
          type="number"
          value={value as number}
          onChange={(e) => onChange(Number(e.target.value))}
          className="w-full px-3 py-1.5 text-sm rounded-lg border border-gray-200 dark:border-neutral-700
                     bg-white dark:bg-neutral-800 text-gray-800 dark:text-gray-200
                     focus:outline-none focus:ring-1 focus:ring-blue-500"
        />
      )}
    </div>
  )
}

// ─── 主页面 ───────────────────────────────────────────────
export default function ThemesPage() {
  const { activeTheme, allThemes, isDark, setTheme, toggleDark, mounted, getOption, setOption } = useTheme()

  // 自定义面板状态
  const [customizerOpen, setCustomizerOpen] = useState(false)
  const [customizerTheme, setCustomizerTheme] = useState<ThemeMeta | null>(null)
  const [customizerTab, setCustomizerTab] = useState<'options' | 'layout'>('options')

  // 详情弹窗
  const [detailTheme, setDetailTheme] = useState<ThemeMeta | null>(null)

  if (!mounted) {
    return (
      <div className="flex justify-center items-center py-20">
        <div className="w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  const openCustomizer = (theme: ThemeMeta, tab: 'options' | 'layout' = 'options') => {
    // 如果不是当前激活主题，先激活
    if (theme.id !== activeTheme.id) {
      setTheme(theme.id)
    }
    setCustomizerTheme(theme)
    setCustomizerTab(tab)
    setCustomizerOpen(true)
  }

  const handleActivate = (theme: ThemeMeta) => {
    setTheme(theme.id)
    toast.success(`已切换至「${theme.name}」主题`)
  }

  return (
    <div className="space-y-6">
      {/* 页头 */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">主题管理</h1>
          <p className="text-sm text-gray-400 dark:text-neutral-500 mt-0.5">
            选择主题模板，每个主题有独立的布局和功能
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={toggleDark}
            className="flex items-center gap-2 px-3 py-2 rounded-xl border border-gray-200 dark:border-neutral-700
                       text-sm font-medium text-gray-600 dark:text-gray-300
                       hover:bg-gray-50 dark:hover:bg-neutral-800 transition-colors"
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            {isDark ? '浅色' : '暗色'}
          </button>
          <Link
            href="/"
            target="_blank"
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl
                       text-sm font-medium text-gray-600 dark:text-gray-300
                       border border-gray-200 dark:border-neutral-700
                       hover:bg-gray-50 dark:hover:bg-neutral-800 transition-colors"
          >
            <Monitor className="w-4 h-4" />
            预览前台
            <ExternalLink className="w-3 h-3" />
          </Link>
        </div>
      </div>

      {/* 当前激活主题卡片 */}
      <div className="bg-white dark:bg-neutral-900 rounded-2xl border-2 border-blue-500 dark:border-blue-400
                      shadow-sm overflow-hidden">
        <div className="px-5 py-4 bg-blue-50 dark:bg-blue-900/20 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-5 h-5 bg-blue-500 dark:bg-blue-400 rounded-full flex items-center justify-center">
              <Check className="w-3 h-3 text-white" />
            </div>
            <span className="font-semibold text-blue-700 dark:text-blue-300 text-sm">
              当前主题：{activeTheme.name}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => openCustomizer(activeTheme, 'layout')}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium
                         bg-gray-100 dark:bg-neutral-800 text-gray-700 dark:text-gray-300
                         hover:bg-gray-200 dark:hover:bg-neutral-700 transition-colors"
            >
              <LayoutTemplate className="w-3.5 h-3.5" />
              布局
            </button>
            <button
              onClick={() => openCustomizer(activeTheme, 'options')}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium
                         bg-blue-600 text-white hover:bg-blue-700 transition-colors"
            >
              <Settings2 className="w-3.5 h-3.5" />
              设置
            </button>
          </div>
        </div>
        <div className="p-5 flex flex-col sm:flex-row gap-5">
          <div className="sm:w-56 shrink-0">
            <ThemeThumbnail theme={activeTheme} size="lg" />
          </div>
          <div className="flex-1">
            <p className="text-sm text-gray-500 dark:text-gray-400 leading-relaxed mb-4">
              {activeTheme.description}
            </p>
            <div className="flex flex-wrap gap-1.5 mb-4">
              <FeatureBadge label="特色图" enabled={activeTheme.supports.featuredImage} />
              <FeatureBadge label="侧边栏" enabled={activeTheme.supports.sidebar} />
              <FeatureBadge label="杂志布局" enabled={activeTheme.supports.magazineLayout} />
              <FeatureBadge label="宽屏布局" enabled={activeTheme.supports.wideLayout} />
              <FeatureBadge label="暗色模式" enabled={activeTheme.supports.darkMode} />
              <FeatureBadge label="自定义色" enabled={activeTheme.supports.customColors} />
            </div>
            <div className="flex flex-wrap gap-1.5">
              {activeTheme.tags?.map((tag) => (
                <span key={tag}
                  className="text-xs px-2 py-0.5 rounded-full bg-gray-100 dark:bg-neutral-800
                             text-gray-500 dark:text-gray-400">
                  {tag}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* 所有主题列表 */}
      <div>
        <div className="flex items-center gap-2 mb-4">
          <Sparkles className="w-4 h-4 text-gray-400 dark:text-neutral-500" />
          <h2 className="font-semibold text-gray-700 dark:text-gray-300">所有主题</h2>
          <span className="text-xs text-gray-400 bg-gray-100 dark:bg-neutral-800 px-2 py-0.5 rounded-full">
            {allThemes.length} 个
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {THEME_REGISTRY.map((entry) => {
            const theme = entry.meta
            const isActive = theme.id === activeTheme.id

            return (
              <div
                key={theme.id}
                className={`relative bg-white dark:bg-neutral-900 rounded-2xl overflow-hidden
                             border-2 transition-all duration-200 group
                             ${isActive
                    ? 'border-blue-500 dark:border-blue-400 shadow-md'
                    : 'border-gray-200 dark:border-neutral-800 hover:border-gray-300 dark:hover:border-neutral-700 hover:shadow-md'
                  }`}
              >
                {/* 已激活标记 */}
                {isActive && (
                  <div className="absolute top-3 right-3 z-10 w-6 h-6 bg-blue-500 rounded-full
                                  flex items-center justify-center shadow-sm">
                    <Check className="w-3.5 h-3.5 text-white" />
                  </div>
                )}

                {/* 主题预览图 */}
                <ThemeThumbnail theme={theme} />

                {/* 主题信息 */}
                <div className="p-4">
                  <div className="flex items-start justify-between gap-2 mb-1.5">
                    <div>
                      <h3 className="font-bold text-sm text-gray-900 dark:text-gray-100">{theme.name}</h3>
                      <p className="text-xs text-gray-400 dark:text-neutral-500 mt-0.5">v{theme.version} · {theme.author.name}</p>
                    </div>
                    <div
                      className="w-4 h-4 rounded-full shrink-0 mt-0.5 border border-white dark:border-neutral-700 shadow-sm"
                      style={{ backgroundColor: theme.previewColor }}
                    />
                  </div>

                  <p className="text-xs text-gray-500 dark:text-neutral-500 line-clamp-2 mb-3 leading-relaxed">
                    {theme.description}
                  </p>

                  {/* 功能标签 */}
                  <div className="flex flex-wrap gap-1 mb-3">
                    {theme.tags?.slice(0, 4).map((tag) => (
                      <span key={tag}
                        className="text-xs px-1.5 py-0.5 rounded bg-gray-100 dark:bg-neutral-800
                                   text-gray-400 dark:text-neutral-500">
                        {tag}
                      </span>
                    ))}
                  </div>

                  {/* 操作按钮 */}
                  <div className="flex items-center gap-2">
                    {isActive ? (
                      <>
                        <button
                          onClick={() => openCustomizer(theme)}
                          className="flex-1 flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg
                                     text-xs font-medium bg-blue-600 text-white hover:bg-blue-700 transition-colors"
                        >
                          <Settings2 className="w-3 h-3" />
                          自定义
                        </button>
                        <button
                          onClick={() => setDetailTheme(theme)}
                          className="px-2.5 py-1.5 rounded-lg text-xs font-medium
                                     bg-gray-100 dark:bg-neutral-800 text-gray-600 dark:text-gray-400
                                     hover:bg-gray-200 dark:hover:bg-neutral-700 transition-colors"
                        >
                          <Info className="w-3.5 h-3.5" />
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          onClick={() => handleActivate(theme)}
                          className="flex-1 flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg
                                     text-xs font-medium bg-gray-100 dark:bg-neutral-800
                                     text-gray-700 dark:text-gray-300
                                     hover:bg-blue-50 dark:hover:bg-blue-900/20
                                     hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                        >
                          启用
                        </button>
                        <button
                          onClick={() => { handleActivate(theme); setTimeout(() => openCustomizer(theme), 100) }}
                          className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium
                                     bg-gray-100 dark:bg-neutral-800 text-gray-600 dark:text-gray-400
                                     hover:bg-gray-200 dark:hover:bg-neutral-700 transition-colors"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => setDetailTheme(theme)}
                          className="px-2.5 py-1.5 rounded-lg text-xs font-medium
                                     bg-gray-100 dark:bg-neutral-800 text-gray-600 dark:text-gray-400
                                     hover:bg-gray-200 dark:hover:bg-neutral-700 transition-colors"
                        >
                          <Info className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}

                    {/* 卸载（内置不可卸载） */}
                    {!theme.builtin && !isActive && (
                      <button
                        onClick={() => toast.error('卸载功能开发中')}
                        className="px-2.5 py-1.5 rounded-lg text-xs font-medium
                                   bg-red-50 dark:bg-red-900/20 text-red-500 dark:text-red-400
                                   hover:bg-red-100 dark:hover:bg-red-900/30 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )
          })}

          {/* 安装更多占位卡片 */}
          <div className="bg-gray-50 dark:bg-neutral-900/50 rounded-2xl border-2 border-dashed
                          border-gray-200 dark:border-neutral-800 flex flex-col items-center justify-center
                          gap-3 p-8 min-h-[280px]">
            <div className="w-10 h-10 rounded-xl bg-gray-100 dark:bg-neutral-800
                            flex items-center justify-center text-gray-400">
              <Download className="w-5 h-5" />
            </div>
            <div className="text-center">
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">安装更多主题</p>
              <p className="text-xs text-gray-400 dark:text-neutral-600 mt-1">从社区安装主题包</p>
            </div>
            <button
              onClick={() => toast('主题商店功能开发中 🚀', { icon: '🎨' })}
              className="px-4 py-2 rounded-lg text-xs font-medium
                         bg-white dark:bg-neutral-800 border border-gray-200 dark:border-neutral-700
                         text-gray-600 dark:text-gray-400
                         hover:bg-gray-50 dark:hover:bg-neutral-700 transition-colors"
            >
              浏览主题商店
            </button>
          </div>
        </div>
      </div>

      {/* ── Customizer 侧边面板 ── */}
      {customizerOpen && customizerTheme && (
        <div className="fixed inset-0 z-50 flex">
          {/* 背景遮罩 */}
          <div className="flex-1 bg-black/20 dark:bg-black/40" onClick={() => setCustomizerOpen(false)} />

          {/* 面板 */}
          <div className="w-80 bg-white dark:bg-neutral-900 shadow-2xl flex flex-col
                          border-l border-gray-200 dark:border-neutral-800">
            {/* 面板头 */}
            <div className="px-5 py-4 border-b border-gray-100 dark:border-neutral-800">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h3 className="font-bold text-sm text-gray-900 dark:text-gray-100">
                    {customizerTheme.name}
                  </h3>
                  <p className="text-xs text-gray-400 mt-0.5">修改后保存生效</p>
                </div>
                <button
                  onClick={() => setCustomizerOpen(false)}
                  className="p-1.5 rounded-lg text-gray-400 hover:bg-gray-100 dark:hover:bg-neutral-800 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              {/* 标签切换 */}
              <div className="flex gap-1 bg-gray-100 dark:bg-neutral-800 rounded-lg p-0.5">
                <button
                  onClick={() => setCustomizerTab('options')}
                  className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-colors
                    ${customizerTab === 'options'
                      ? 'bg-white dark:bg-neutral-700 text-gray-800 dark:text-gray-100 shadow-sm'
                      : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200'
                    }`}
                >
                  主题设置
                </button>
                <button
                  onClick={() => setCustomizerTab('layout')}
                  className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-colors
                    ${customizerTab === 'layout'
                      ? 'bg-white dark:bg-neutral-700 text-gray-800 dark:text-gray-100 shadow-sm'
                      : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200'
                    }`}
                >
                  页面布局
                </button>
              </div>
            </div>

            {/* 内容区 */}
            <div className="flex-1 overflow-y-auto p-5">
              {customizerTab === 'options' && (
                <div className="space-y-5">
                  {(!customizerTheme.options || customizerTheme.options.length === 0) ? (
                    <p className="text-sm text-gray-400 dark:text-neutral-600 text-center py-8">
                      此主题无自定义选项
                    </p>
                  ) : (
                    customizerTheme.options.map((opt) => (
                      <OptionEditor
                        key={opt.key}
                        option={opt}
                        value={getOption(opt.key)}
                        onChange={(val) => setOption(opt.key, val)}
                      />
                    ))
                  )}
                </div>
              )}
              {customizerTab === 'layout' && customizerTheme && (
                <LayoutEditor theme={customizerTheme} />
              )}
            </div>

            {/* 底部操作 */}
            <div className="px-5 py-4 border-t border-gray-100 dark:border-neutral-800 space-y-2">
              <Link
                href="/"
                target="_blank"
                className="flex items-center justify-center gap-2 w-full px-4 py-2.5 rounded-xl
                           bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 transition-colors"
              >
                <ExternalLink className="w-4 h-4" />
                查看前台效果
              </Link>
              <button
                onClick={() => setCustomizerOpen(false)}
                className="w-full px-4 py-2 rounded-xl text-sm font-medium text-gray-600 dark:text-gray-400
                           bg-gray-100 dark:bg-neutral-800 hover:bg-gray-200 dark:hover:bg-neutral-700 transition-colors"
              >
                完成
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── 主题详情弹窗 ── */}
      {detailTheme && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40 dark:bg-black/60" onClick={() => setDetailTheme(null)} />
          <div className="relative bg-white dark:bg-neutral-900 rounded-2xl shadow-2xl
                          w-full max-w-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100 dark:border-neutral-800 flex items-center justify-between">
              <h3 className="font-bold text-gray-900 dark:text-gray-100">{detailTheme.name}</h3>
              <button onClick={() => setDetailTheme(null)}
                className="p-1.5 rounded-lg text-gray-400 hover:bg-gray-100 dark:hover:bg-neutral-800">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <ThemeThumbnail theme={detailTheme} size="lg" />

              <p className="text-sm text-gray-600 dark:text-gray-400 leading-relaxed">
                {detailTheme.description}
              </p>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-gray-400 dark:text-neutral-500">作者</span>
                  <p className="font-medium text-gray-700 dark:text-gray-300 mt-0.5">{detailTheme.author.name}</p>
                </div>
                <div>
                  <span className="text-gray-400 dark:text-neutral-500">版本</span>
                  <p className="font-medium text-gray-700 dark:text-gray-300 mt-0.5">v{detailTheme.version}</p>
                </div>
              </div>

              <div>
                <p className="text-xs text-gray-400 dark:text-neutral-500 mb-2">支持功能</p>
                <div className="flex flex-wrap gap-1.5">
                  {Object.entries(detailTheme.supports)
                    .filter(([, v]) => v)
                    .map(([key]) => (
                      <span key={key} className="text-xs px-2 py-0.5 rounded-full
                                                  bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400">
                        {key}
                      </span>
                    ))}
                </div>
              </div>

              {detailTheme.widgetAreas && detailTheme.widgetAreas.length > 0 && (
                <div>
                  <p className="text-xs text-gray-400 dark:text-neutral-500 mb-2">小工具区域</p>
                  <div className="space-y-1.5">
                    {detailTheme.widgetAreas.map((area) => (
                      <div key={area.id} className="text-xs p-2 rounded-lg bg-gray-50 dark:bg-neutral-800">
                        <span className="font-medium text-gray-700 dark:text-gray-300">{area.name}</span>
                        {area.description && (
                          <span className="text-gray-400 ml-2">{area.description}</span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
            <div className="px-6 py-4 border-t border-gray-100 dark:border-neutral-800 flex gap-2">
              {detailTheme.id !== activeTheme.id ? (
                <button
                  onClick={() => { handleActivate(detailTheme); setDetailTheme(null) }}
                  className="flex-1 px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 transition-colors"
                >
                  启用此主题
                </button>
              ) : (
                <button
                  onClick={() => { setDetailTheme(null); openCustomizer(detailTheme) }}
                  className="flex-1 px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 transition-colors"
                >
                  自定义设置
                </button>
              )}
              <button onClick={() => setDetailTheme(null)}
                className="px-4 py-2 rounded-xl text-sm font-medium text-gray-600 dark:text-gray-400
                           bg-gray-100 dark:bg-neutral-800 hover:bg-gray-200 dark:hover:bg-neutral-700">
                关闭
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
