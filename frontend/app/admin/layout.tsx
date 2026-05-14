/**
 * 后台布局（管理后台的公共 Layout）
 * 包含：侧边栏导航 + 顶部栏 + 暗色模式切换 + 宽度模式切换（全屏 / 固定宽度）
 */
'use client'

import { useEffect, useState, createContext, useContext } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import Link from 'next/link'
import {
  LayoutDashboard,
  FileText,
  Tag,
  Settings,
  Puzzle,
  LogOut,
  ChevronRight,
  Pen,
  Palette,
  BookOpen,
  Maximize2,
  Minimize2,
} from 'lucide-react'
import { useAuthStore, loadAuthFromStorage } from '@/lib/store'
import { useTheme } from '@/components/theme-provider'
import { ColorModeIconButton } from '@/components/color-mode-switcher'
import { useLayoutMode, type LayoutMode } from '@/lib/use-layout-mode'
import { cn } from '@/lib/utils'
import toast from 'react-hot-toast'

// ─── Layout Mode Context ───────────────────────────────────
interface LayoutModeContextValue {
  mode: LayoutMode
  isFull: boolean
  isWide: boolean
}
const LayoutModeContext = createContext<LayoutModeContextValue>({
  mode: 'full',
  isFull: true,
  isWide: false,
})

/** 子页面通过这个 hook 获取当前宽度模式，按需调整自己的布局 */
export function useAdminLayoutMode() {
  return useContext(LayoutModeContext)
}

// ─── 侧边栏菜单配置 ────────────────────────────────────────
const menuItems = [
  {
    group: '内容管理',
    items: [
      { href: '/admin', label: '仪表盘', icon: LayoutDashboard, exact: true },
      { href: '/admin/posts', label: '文章管理', icon: FileText, exact: false },
      { href: '/admin/pages', label: '单页管理', icon: BookOpen, exact: false },
      { href: '/admin/tags', label: '标签管理', icon: Tag, exact: false },
    ],
  },
  {
    group: '外观',
    items: [
      { href: '/admin/themes', label: '主题管理', icon: Palette, exact: false },
    ],
  },
  {
    group: '系统',
    items: [
      { href: '/admin/plugins', label: '插件管理', icon: Puzzle, exact: false },
      { href: '/admin/settings', label: '系统设置', icon: Settings, exact: false },
    ],
  },
]

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const pathname = usePathname()
  const { isAuthenticated, user, clearAuth, setAuth } = useAuthStore()
  const { isDark, mounted: themeMounted } = useTheme()
  const { mode, isFull, isWide, toggle: toggleLayout, mounted: layoutMounted } = useLayoutMode()

  // 客户端 hydration 完成标记（使用 useState 避免 Zustand 状态同步问题）
  const [mounted, setMounted] = useState(false)

  // 初始化：从 localStorage 恢复认证状态
  useEffect(() => {
    const { token, user } = loadAuthFromStorage()
    if (token && user) {
      setAuth(token, user)
    }
    setMounted(true)
  }, [setAuth])

  // 未登录则跳转到登录页（mounted 变化时检查）
  useEffect(() => {
    if (mounted && !isAuthenticated && pathname !== '/admin/login') {
      router.push('/admin/login')
    }
  }, [mounted, isAuthenticated, pathname, router])

  // 登录页不显示后台布局
  if (pathname === '/admin/login') {
    return <>{children}</>
  }

  // 等待 hydration 完成
  if (!mounted) {
    return null
  }

  if (!isAuthenticated) {
    return null // 等待跳转
  }

  const handleLogout = () => {
    clearAuth()
    toast.success('已退出登录')
    router.push('/admin/login')
  }

  return (
    <LayoutModeContext.Provider value={{ mode, isFull, isWide }}>
      <div className={cn(
        'flex h-screen bg-gray-100 dark:bg-neutral-900 overflow-hidden',
        isWide && 'max-w-7xl mx-auto'
      )}>
        {/* ============ 侧边栏 ============ */}
        <aside className="w-60 bg-white dark:bg-neutral-800 border-r border-gray-200 dark:border-neutral-700 flex flex-col shadow-sm shrink-0">
          {/* Logo — 高度与顶栏 h-14 对齐 */}
          <div className="h-14 px-5 flex items-center border-b border-gray-200 dark:border-neutral-700 shrink-0">
            <Link href="/" className="flex items-center gap-2.5 font-bold text-gray-900 dark:text-gray-100">
              <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-blue-700
                              dark:from-blue-600 dark:to-blue-800
                              rounded-lg flex items-center justify-center shrink-0">
                <Pen className="w-4 h-4 text-white" />
              </div>
              <div>
                <div className="text-base leading-tight">Viblog</div>
                <div className="text-xs text-gray-400 dark:text-gray-500 font-normal leading-tight">后台管理系统</div>
              </div>
            </Link>
          </div>

          {/* 菜单 */}
          <nav className="flex-1 p-3 overflow-y-auto">
            {menuItems.map((group) => (
              <div key={group.group} className="mb-4">
                <div className="px-3 py-1 text-xs font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500 mb-1">
                  {group.group}
                </div>
                {group.items.map((item) => {
                  const isActive = item.exact
                    ? pathname === item.href
                    : pathname.startsWith(item.href) && item.href !== '/admin'
                      || (item.href === '/admin' && pathname === '/admin')

                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={cn(
                        'flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium mb-0.5 transition-all',
                        isActive
                          ? 'bg-blue-50 dark:bg-blue-600/20 text-blue-700 dark:text-blue-400'
                          : 'text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-neutral-700 hover:text-gray-800 dark:hover:text-gray-200'
                      )}
                    >
                      <item.icon className={cn('w-4 h-4', isActive ? 'text-blue-600 dark:text-blue-400' : 'text-gray-400 dark:text-gray-500')} />
                      <span className="flex-1">{item.label}</span>
                      {isActive && <ChevronRight className="w-3.5 h-3.5 text-blue-500 dark:text-blue-400" />}
                    </Link>
                  )
                })}
              </div>
            ))}
          </nav>

          {/* 底部用户信息 */}
          <div className="p-3 border-t border-gray-200 dark:border-neutral-700 shrink-0">
            <div className="flex items-center gap-3 px-3 py-2 rounded-xl hover:bg-gray-50 dark:hover:bg-neutral-700 cursor-pointer">
              <div className="w-8 h-8 bg-blue-600 dark:bg-blue-700 rounded-full
                              flex items-center justify-center text-white text-sm font-bold shrink-0">
                {user?.nickname?.charAt(0) || user?.username?.charAt(0) || 'U'}
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium text-gray-900 dark:text-gray-100 truncate">
                  {user?.nickname || user?.username}
                </div>
                <div className="text-xs text-gray-400 dark:text-gray-500">{user?.role}</div>
              </div>
              <button
                onClick={handleLogout}
                className="p-1 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                title="退出登录"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </aside>

        {/* ============ 主内容区 ============ */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* 顶部面包屑 — 高度与侧边栏 Logo 区 h-14 对齐 */}
          <header className="h-14 bg-white dark:bg-neutral-800 border-b border-gray-200 dark:border-neutral-700 flex items-center justify-between px-4 sm:px-6 shadow-sm shrink-0">
            <div className="flex-shrink-0 min-w-0">
              <BreadCrumb pathname={pathname} />
            </div>

            {/* 右侧操作区 */}
            <div className="flex items-center gap-1 flex-shrink-0">

              {/* 宽度模式切换 */}
              {layoutMounted && (
                <button
                  onClick={toggleLayout}
                  className="p-2 rounded-lg text-gray-500 dark:text-gray-300
                             hover:text-gray-700 dark:hover:text-gray-100
                             hover:bg-gray-100 dark:hover:bg-neutral-700 transition-colors"
                  title={isFull ? '切换为固定宽度模式' : '切换为全屏模式'}
                >
                  {isFull
                    ? <Minimize2 className="w-5 h-5" />
                    : <Maximize2 className="w-5 h-5" />
                  }
                </button>
              )}

              {/* 明暗模式切换（点击循环） */}
              {themeMounted && (
                <ColorModeIconButton className="p-2 rounded-lg text-gray-500 dark:text-gray-300
                   hover:text-gray-700 dark:hover:text-gray-100
                   hover:bg-gray-100 dark:hover:bg-neutral-700 transition-colors" />
              )}
            </div>
          </header>

          {/* 页面内容 — 直接填充，无额外包装 */}
          <main className="flex-1 overflow-auto bg-gray-100 dark:bg-neutral-900 p-6">
            {children}
          </main>
        </div>
      </div>
    </LayoutModeContext.Provider>
  )
}

/** 面包屑导航 */
function BreadCrumb({ pathname }: { pathname: string }) {
  const crumbs: { label: string; href?: string }[] = [
    { label: '后台', href: '/admin' },
  ]

  if (pathname === '/admin') {
    crumbs.push({ label: '仪表盘' })
  } else if (pathname.startsWith('/admin/posts')) {
    crumbs.push({ label: '文章管理', href: '/admin/posts' })
    if (pathname === '/admin/posts/new') crumbs.push({ label: '新建文章' })
    else if (pathname.match(/\/admin\/posts\/\d+/)) crumbs.push({ label: '编辑文章' })
  } else if (pathname.startsWith('/admin/tags')) {
    crumbs.push({ label: '标签管理' })
  } else if (pathname.startsWith('/admin/pages')) {
    crumbs.push({ label: '单页管理' })
  } else if (pathname.startsWith('/admin/plugins')) {
    crumbs.push({ label: '插件管理' })
  } else if (pathname.startsWith('/admin/themes')) {
    crumbs.push({ label: '主题管理' })
  } else if (pathname.startsWith('/admin/settings')) {
    crumbs.push({ label: '系统设置' })
  }

  return (
    <div className="flex items-center gap-2 text-sm h-full">
      {crumbs.map((crumb, i) => (
        <span key={i} className="flex items-center gap-2">
          {i > 0 && <ChevronRight className="w-4 h-4 text-gray-300 dark:text-gray-600" />}
          {crumb.href && i < crumbs.length - 1 ? (
            <Link href={crumb.href} className="text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200">
              {crumb.label}
            </Link>
          ) : (
            <span className="font-medium text-gray-800 dark:text-gray-200">{crumb.label}</span>
          )}
        </span>
      ))}
    </div>
  )
}
