'use client'
/**
 * Minimal 主题 —— Header
 * 极简单行：只有 Logo + 少数链接 + 暗色切换
 */
import Link from 'next/link'
import { useState } from 'react'
import { Palette, Check, Menu, X, Search } from 'lucide-react'
import { useAuthStore } from '@/lib/store'
import { useTheme } from '@/components/theme-provider'
import { useNavPages } from '@/lib/use-nav-pages'
import { ColorModeSwitcher, ColorModeIconButton } from '@/components/color-mode-switcher'

export function Header() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [themeOpen, setThemeOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const { isAuthenticated, _hasHydrated } = useAuthStore()
  const { activeTheme, mounted, allThemes, setTheme, getOption } = useTheme()
  const { pages: navPages } = useNavPages()

  const siteTitle = (getOption('siteTitle') as string) || 'Viblog'
  const fontStyle = (getOption('fontStyle') as string) || 'serif'

  const fontClass = fontStyle === 'serif'
    ? 'font-serif'
    : fontStyle === 'mono'
    ? 'font-mono'
    : 'font-sans'

  const fixedLinks = [
    { href: '/archives', label: '文章' },
    { href: '/tags', label: '标签' },
  ]
  const pageLinks = navPages.map((p) => ({ href: `/pages/${p.slug}`, label: p.title }))
  const navLinks = [...fixedLinks, ...pageLinks]

  return (
    <header className="border-b border-gray-200 dark:border-neutral-800 bg-white dark:bg-black">
      <div className="max-w-3xl mx-auto px-6 py-5 flex items-center justify-between">
        {/* Logo 极简文字 */}
        <Link href="/" className={`${fontClass} text-xl font-bold text-gray-900 dark:text-gray-100 tracking-tight`}>
          {siteTitle}
        </Link>

        {/* 桌面导航（极简，仅几个字） */}
        <nav className="hidden md:flex items-center gap-6 text-sm text-gray-500 dark:text-gray-500">
          {navLinks.map((link) => (
            <Link key={link.href} href={link.href}
              className="hover:text-gray-900 dark:hover:text-gray-100 transition-colors">
              {link.label}
            </Link>
          ))}
        </nav>

        {/* 工具栏 */}
        <div className="flex items-center gap-1">
          {/* 搜索 */}
          <button onClick={() => setSearchOpen(!searchOpen)}
            className="p-1.5 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors">
            <Search className="w-4 h-4" />
          </button>

          {/* 主题选择 */}
          {mounted && (
            <div className="relative">
              <button onClick={() => setThemeOpen(!themeOpen)}
                className="p-1.5 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors">
                <Palette className="w-4 h-4" />
              </button>
              {themeOpen && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setThemeOpen(false)} />
                  <div className="absolute right-0 top-full mt-2 w-56
                                  bg-white dark:bg-neutral-950 border border-gray-200 dark:border-neutral-800
                                  shadow-lg z-20">
                    {allThemes.map((t) => (
                      <button key={t.id}
                        onClick={() => { setTheme(t.id); setThemeOpen(false) }}
                        className="w-full flex items-center gap-3 px-4 py-2.5
                                   hover:bg-gray-50 dark:hover:bg-neutral-900 transition-colors text-left">
                        <div className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: t.previewColor }} />
                        <span className="text-sm text-gray-700 dark:text-gray-300 flex-1">{t.name}</span>
                        {t.id === activeTheme.id && (
                          <Check className="w-3 h-3 text-gray-400 shrink-0" />
                        )}
                      </button>
                    ))}
                    <div className="px-4 py-2.5 border-t border-gray-100 dark:border-neutral-800 space-y-2">
                      <ColorModeSwitcher />
                      <Link href="/admin/themes" onClick={() => setThemeOpen(false)}
                        className="block text-xs text-gray-400 hover:text-gray-600 dark:hover:text-gray-400">
                        主题管理 →
                      </Link>
                    </div>
                  </div>
                </>
              )}
            </div>
          )}

          {/* 明暗 */}
          {mounted && (
            <ColorModeIconButton
              className="p-1.5 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
            />
          )}

          <button onClick={() => setMenuOpen(!menuOpen)}
            className="md:hidden p-1.5 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300">
            {menuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* 搜索 */}
      {searchOpen && (
        <div className="max-w-3xl mx-auto px-6 pb-4">
          <form action="/search" method="get">
            <input name="q" type="text" placeholder="搜索..." autoFocus
              className="w-full px-0 py-2 text-sm bg-transparent border-0 border-b border-gray-300 dark:border-neutral-700
                         text-gray-800 dark:text-gray-200 placeholder-gray-400
                         focus:outline-none focus:border-gray-900 dark:focus:border-gray-100 transition-colors" />
          </form>
        </div>
      )}

      {/* 移动菜单 */}
      {menuOpen && (
        <nav className="md:hidden max-w-3xl mx-auto px-6 pb-4 border-t border-gray-100 dark:border-neutral-800">
          {[{ href: '/', label: '首页' }, ...navLinks].map((link) => (
            <Link key={link.href} href={link.href} onClick={() => setMenuOpen(false)}
              className="block py-2.5 text-sm text-gray-600 dark:text-gray-400
                         hover:text-gray-900 dark:hover:text-gray-100 border-b border-gray-50 dark:border-neutral-900">
              {link.label}
            </Link>
          ))}
        </nav>
      )}
    </header>
  )
}
