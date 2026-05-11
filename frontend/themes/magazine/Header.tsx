'use client'
/**
 * Magazine 主题 —— Header
 * 双层导航：顶部黑色条 + 主导航栏（带 Logo 和分类）
 */

import Link from 'next/link'
import { useState } from 'react'
import { Search, Menu, X, Palette, Check, Zap } from 'lucide-react'
import { useAuthStore } from '@/lib/store'
import { useTheme } from '@/components/theme-provider'
import { useNavPages } from '@/lib/use-nav-pages'
import { ColorModeSwitcher, ColorModeIconButton } from '@/components/color-mode-switcher'

export function Header() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [themeOpen, setThemeOpen] = useState(false)
  const { isAuthenticated, _hasHydrated } = useAuthStore()
  const { activeTheme, mounted, allThemes, setTheme, getOption } = useTheme()
  const { pages: navPages } = useNavPages()

  const siteTitle = (getOption('siteTitle') as string) || 'Viblog'
  const accentColor = (getOption('accentColor') as string) || '#dc2626'

  const fixedLinks = [
    { href: '/', label: '首页' },
    { href: '/archives', label: '文章' },
    { href: '/tags', label: '标签' },
  ]
  const pageLinks = navPages.map((p) => ({ href: `/pages/${p.slug}`, label: p.title }))
  const navLinks = [...fixedLinks, ...pageLinks]

  return (
    <header className="sticky top-0 z-50 shadow-md">
      {/* 顶部工具条 */}
      <div className="bg-neutral-900 dark:bg-black text-white text-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-8 flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-gray-400">
            <Zap className="w-3 h-3" style={{ color: accentColor }} />
            <span>最新资讯，每日更新</span>
          </div>
          <div className="flex items-center gap-4">
            {_hasHydrated && (isAuthenticated ? (
              <Link href="/admin" className="text-gray-400 hover:text-white transition-colors">后台管理</Link>
            ) : (
              <Link href="/admin/login" className="text-gray-400 hover:text-white transition-colors">登录</Link>
            ))}
          </div>
        </div>
      </div>

      {/* 主导航 */}
      <div className="bg-white dark:bg-neutral-900 border-b border-gray-200 dark:border-neutral-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Logo */}
            <Link href="/" className="flex items-center gap-2">
              <div
                className="h-8 flex items-center px-3 rounded font-black text-white text-lg tracking-tight"
                style={{ backgroundColor: accentColor }}
              >
                {siteTitle.charAt(0)}
              </div>
              <span className="font-black text-xl text-gray-900 dark:text-white tracking-tight">
                {siteTitle}
              </span>
            </Link>

            {/* 桌面分类导航 */}
            <nav className="hidden md:flex items-center gap-1">
              {navLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="px-4 py-2 text-sm font-semibold text-gray-700 dark:text-gray-300
                             hover:text-white hover:bg-red-600 dark:hover:bg-red-700
                             rounded transition-all duration-200"
                  onMouseEnter={(e) => {
                    ;(e.currentTarget as HTMLElement).style.backgroundColor = accentColor
                    ;(e.currentTarget as HTMLElement).style.color = 'white'
                  }}
                  onMouseLeave={(e) => {
                    ;(e.currentTarget as HTMLElement).style.backgroundColor = ''
                    ;(e.currentTarget as HTMLElement).style.color = ''
                  }}
                >
                  {link.label}
                </Link>
              ))}
            </nav>

            {/* 工具栏 */}
            <div className="flex items-center gap-1">
              {mounted && (
                <div className="relative">
                  <button
                    onClick={() => { setThemeOpen(!themeOpen); setSearchOpen(false) }}
                    className="p-2 rounded text-gray-500 dark:text-gray-400
                               hover:bg-gray-100 dark:hover:bg-neutral-800 transition-colors"
                    title="切换主题"
                  >
                    <Palette size={18} />
                  </button>
                  {themeOpen && (
                    <>
                      <div className="fixed inset-0 z-10" onClick={() => setThemeOpen(false)} />
                      <div className="absolute right-0 top-full mt-1 w-64
                                      bg-white dark:bg-neutral-800 shadow-xl
                                      border border-gray-200 dark:border-neutral-700 z-20">
                        <div className="px-4 py-3 border-b border-gray-100 dark:border-neutral-700
                                        flex items-center justify-between bg-gray-50 dark:bg-neutral-800">
                          <span className="text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400">选择主题</span>
                          <ColorModeSwitcher />
                        </div>
                        <div className="py-1">
                          {allThemes.map((t) => (
                            <button
                              key={t.id}
                              onClick={() => { setTheme(t.id); setThemeOpen(false) }}
                              className="w-full flex items-center gap-3 px-4 py-2.5
                                         hover:bg-gray-50 dark:hover:bg-neutral-700 transition-colors text-left"
                            >
                              <div className="w-6 h-6 rounded shrink-0"
                                style={{ backgroundColor: t.previewColor }} />
                              <span className="text-sm text-gray-800 dark:text-gray-200 flex-1">{t.name}</span>
                              {t.id === activeTheme.id && <Check className="w-3.5 h-3.5 text-gray-500" />}
                            </button>
                          ))}
                        </div>
                        <div className="px-4 py-2 border-t border-gray-100 dark:border-neutral-700">
                          <Link href="/admin/themes" onClick={() => setThemeOpen(false)}
                            className="text-xs text-red-600 dark:text-red-400 hover:underline font-medium">
                            主题管理 →
                          </Link>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              )}

              {mounted && (
                <ColorModeIconButton
                  className="p-2 rounded text-gray-500 dark:text-gray-400
                             hover:bg-gray-100 dark:hover:bg-neutral-800 transition-colors"
                />
              )}

              <button
                onClick={() => { setSearchOpen(!searchOpen); setThemeOpen(false) }}
                className="p-2 rounded text-gray-500 dark:text-gray-400
                           hover:bg-gray-100 dark:hover:bg-neutral-800 transition-colors"
              >
                <Search className="w-5 h-5" />
              </button>

              <button
                onClick={() => setMenuOpen(!menuOpen)}
                className="md:hidden p-2 rounded text-gray-500 dark:text-gray-400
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
                  className="w-full px-4 py-2.5 border border-gray-300 dark:border-neutral-700
                             bg-white dark:bg-neutral-800 text-gray-800 dark:text-gray-100 text-sm
                             placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-red-500"
                />
              </form>
            </div>
          )}

          {/* 移动端菜单 */}
          {menuOpen && (
            <nav className="md:hidden pb-4 border-t border-gray-100 dark:border-neutral-800">
              {navLinks.map((link) => (
                <Link key={link.href} href={link.href}
                  onClick={() => setMenuOpen(false)}
                  className="block px-4 py-3 text-sm font-semibold text-gray-700 dark:text-gray-300
                             hover:bg-gray-50 dark:hover:bg-neutral-800 border-b border-gray-50 dark:border-neutral-800">
                  {link.label}
                </Link>
              ))}
            </nav>
          )}
        </div>
      </div>
    </header>
  )
}
