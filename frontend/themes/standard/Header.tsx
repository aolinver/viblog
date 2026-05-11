'use client'
/**
 * Standard 主题 —— 公共 Header 组件
 * 粘性导航：Logo + 导航链接 + 主题/暗色切换 + 搜索
 */

import Link from 'next/link'
import { useState } from 'react'
import { Search, Menu, X, Pen, Palette, Check } from 'lucide-react'
import { useAuthStore } from '@/lib/store'
import { useTheme } from '@/components/theme-provider'
import { useNavPages } from '@/lib/use-nav-pages'
import { ColorModeSwitcher, ColorModeIconButton } from '@/components/color-mode-switcher'

export function Header() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [themeOpen, setThemeOpen] = useState(false)
  const { user, isAuthenticated, _hasHydrated } = useAuthStore()
  const { activeTheme, mounted, allThemes, setTheme, getOption } = useTheme()
  const { pages: navPages } = useNavPages()

  const siteTitle = (getOption('siteTitle') as string) || 'Viblog'
  const siteDesc = (getOption('siteDescription') as string) || '记录技术与生活'

  // 固定导航项 + 动态单页（show_in_nav=true）
  const fixedLinks = [
    { href: '/', label: '首页' },
    { href: '/archives', label: '归档' },
    { href: '/tags', label: '标签' },
  ]
  const pageLinks = navPages.map((p) => ({ href: `/pages/${p.slug}`, label: p.title }))
  const navLinks = [...fixedLinks, ...pageLinks]

  return (
    <header className="sticky top-0 z-50 bg-white/95 dark:bg-neutral-900/95 backdrop-blur-md
                        border-b border-gray-100 dark:border-neutral-800 shadow-sm">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2">
            <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-blue-700
                            rounded-lg flex items-center justify-center shrink-0">
              <Pen className="w-4 h-4 text-white" />
            </div>
            <div className="leading-tight">
              <div className="font-bold text-gray-900 dark:text-gray-100 text-lg leading-none">{siteTitle}</div>
              {siteDesc && (
                <div className="text-xs text-gray-400 dark:text-gray-500 hidden sm:block">{siteDesc}</div>
              )}
            </div>
          </Link>

          {/* 桌面导航 */}
          <nav className="hidden md:flex items-center gap-6">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="text-sm font-medium text-gray-600 dark:text-gray-400
                           hover:text-blue-600 dark:hover:text-blue-400 transition-colors
                           relative group"
              >
                {link.label}
                <span className="absolute -bottom-0.5 left-0 w-0 h-0.5 bg-blue-600 dark:bg-blue-400
                                  group-hover:w-full transition-all duration-300" />
              </Link>
            ))}
          </nav>

          {/* 右侧工具栏 */}
          <div className="flex items-center gap-1">
            {/* 主题切换 */}
            {mounted && (
              <div className="relative">
                <button
                  onClick={() => { setThemeOpen(!themeOpen); setSearchOpen(false) }}
                  className="p-2 rounded-lg text-gray-500 dark:text-gray-400
                             hover:bg-gray-100 dark:hover:bg-neutral-800
                             hover:text-gray-700 dark:hover:text-gray-200 transition-colors"
                  title="切换主题"
                >
                  <Palette size={18} />
                </button>

                {themeOpen && (
                  <>
                    <div className="fixed inset-0 z-10" onClick={() => setThemeOpen(false)} />
                    <div className="absolute right-0 top-full mt-2 w-72
                                    bg-white dark:bg-neutral-800 rounded-2xl shadow-xl
                                    border border-gray-100 dark:border-neutral-700 z-20 overflow-hidden">
                      <div className="px-4 py-3 border-b border-gray-100 dark:border-neutral-700
                                      flex items-center justify-between">
                        <span className="text-sm font-semibold text-gray-800 dark:text-gray-200">外观主题</span>
                        <ColorModeSwitcher />
                      </div>

                      <div className="p-3 grid grid-cols-1 gap-1.5 max-h-64 overflow-y-auto">
                        {allThemes.map((t) => {
                          const isActive = t.id === activeTheme.id
                          return (
                            <button
                              key={t.id}
                              onClick={() => { setTheme(t.id); setThemeOpen(false) }}
                              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all text-left
                                          ${isActive
                                  ? 'bg-blue-50 dark:bg-blue-900/20 ring-1 ring-blue-200 dark:ring-blue-800'
                                  : 'hover:bg-gray-50 dark:hover:bg-neutral-700'}`}
                            >
                              {/* 主题色块预览 */}
                              <div
                                className="w-8 h-8 rounded-lg shrink-0 border border-gray-200 dark:border-neutral-600 shadow-sm overflow-hidden"
                                style={{ backgroundColor: t.previewColor + '20' }}
                              >
                                <div className="h-3 w-full" style={{ backgroundColor: t.previewColor + '40' }} />
                                <div className="flex items-center justify-center h-5">
                                  <div className="w-4 h-1.5 rounded-full" style={{ backgroundColor: t.previewColor }} />
                                </div>
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="text-sm font-medium text-gray-800 dark:text-gray-200 truncate">{t.name}</div>
                                <div className="text-xs text-gray-400 dark:text-neutral-500 truncate">{t.description.substring(0, 28)}…</div>
                              </div>
                              {isActive && <Check className="w-4 h-4 text-blue-500 shrink-0" />}
                            </button>
                          )
                        })}
                      </div>

                      <div className="px-4 py-2.5 border-t border-gray-100 dark:border-neutral-700">
                        <Link
                          href="/admin/themes"
                          onClick={() => setThemeOpen(false)}
                          className="text-xs text-blue-600 dark:text-blue-400 hover:underline"
                        >
                          主题管理 →
                        </Link>
                      </div>
                    </div>
                  </>
                )}
              </div>
            )}

            {/* 明暗切换 */}
            {mounted && (
              <ColorModeIconButton
                className="p-2 rounded-lg text-gray-500 dark:text-gray-400
                           hover:bg-gray-100 dark:hover:bg-neutral-800
                           hover:text-gray-700 dark:hover:text-gray-200 transition-colors"
              />
            )}

            {/* 搜索 */}
            <button
              onClick={() => { setSearchOpen(!searchOpen); setThemeOpen(false) }}
              className="p-2 rounded-lg text-gray-500 dark:text-gray-400
                         hover:bg-gray-100 dark:hover:bg-neutral-800
                         hover:text-gray-700 dark:hover:text-gray-200 transition-colors"
            >
              <Search className="w-5 h-5" />
            </button>

            {/* 登录/后台 */}
            {_hasHydrated && (isAuthenticated ? (
              <Link
                href="/admin"
                className="hidden md:flex items-center gap-1.5 px-4 py-2
                           bg-blue-600 dark:bg-blue-500 text-white text-sm font-medium
                           rounded-lg hover:bg-blue-700 dark:hover:bg-blue-600 transition-colors"
              >
                后台
              </Link>
            ) : (
              <Link
                href="/admin/login"
                className="hidden md:flex items-center gap-1.5 px-4 py-2
                           border border-gray-200 dark:border-neutral-700
                           text-gray-700 dark:text-gray-300 text-sm font-medium
                           rounded-lg hover:bg-gray-50 dark:hover:bg-neutral-800 transition-colors"
              >
                登录
              </Link>
            ))}

            {/* 移动端菜单 */}
            <button
              onClick={() => setMenuOpen(!menuOpen)}
              className="md:hidden p-2 rounded-lg text-gray-500 dark:text-gray-400
                         hover:bg-gray-100 dark:hover:bg-neutral-800"
            >
              {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* 搜索栏 */}
        {searchOpen && (
          <div className="pb-3">
            <form action="/search" method="get">
              <input
                name="q"
                type="text"
                placeholder="搜索文章..."
                autoFocus
                className="w-full px-4 py-2.5 bg-gray-50 dark:bg-neutral-800
                           border border-gray-200 dark:border-neutral-700 rounded-xl
                           text-sm text-gray-800 dark:text-gray-100
                           placeholder-gray-400 dark:placeholder-gray-500
                           focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </form>
          </div>
        )}

        {/* 移动端菜单 */}
        {menuOpen && (
          <nav className="md:hidden pb-4 space-y-1">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMenuOpen(false)}
                className="block px-3 py-2 text-sm font-medium text-gray-700 dark:text-gray-300
                           hover:bg-gray-50 dark:hover:bg-neutral-800
                           hover:text-blue-600 dark:hover:text-blue-400 rounded-lg transition-colors"
              >
                {link.label}
              </Link>
            ))}
            {_hasHydrated && (isAuthenticated ? (
              <Link href="/admin" onClick={() => setMenuOpen(false)}
                className="block px-3 py-2 text-sm font-medium text-gray-700 dark:text-gray-300
                           hover:bg-gray-50 dark:hover:bg-neutral-800 rounded-lg">
                后台管理
              </Link>
            ) : (
              <Link href="/admin/login" onClick={() => setMenuOpen(false)}
                className="block px-3 py-2 text-sm font-medium text-gray-700 dark:text-gray-300
                           hover:bg-gray-50 dark:hover:bg-neutral-800 rounded-lg">
                登录
              </Link>
            ))}
          </nav>
        )}
      </div>
    </header>
  )
}
