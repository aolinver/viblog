/**
 * 前台导航栏组件
 * 包含：Logo、导航链接、搜索、登录/后台
 */
'use client'

import Link from 'next/link'
import { useState } from 'react'
import { Search, Menu, X, Pen } from 'lucide-react'
import { useAuthStore } from '@/lib/store'

export function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const { user, isAuthenticated, _hasHydrated } = useAuthStore()

  return (
    <header className="sticky top-0 z-50 bg-white/95 dark:bg-neutral-900/95 backdrop-blur-md border-b border-gray-100 dark:border-neutral-800 shadow-sm">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2 font-bold text-xl text-gray-900 dark:text-gray-100">
            <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-blue-700 
                            dark:from-blue-600 dark:to-blue-800
                            rounded-lg flex items-center justify-center">
              <Pen className="w-4 h-4 text-white" />
            </div>
            <span>Viblog</span>
          </Link>

          {/* 桌面导航 */}
          <nav className="hidden md:flex items-center gap-6">
            <NavLink href="/">首页</NavLink>
            <NavLink href="/archives">归档</NavLink>
            <NavLink href="/tags">标签</NavLink>
            <NavLink href="/about">关于</NavLink>
          </nav>

          {/* 右侧按钮 */}
          <div className="flex items-center gap-1">
            {/* 搜索按钮 */}
            <button
              onClick={() => setSearchOpen(!searchOpen)}
              className="p-2 rounded-lg text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-neutral-800 hover:text-gray-700 dark:hover:text-gray-200 transition-colors"
            >
              <Search className="w-5 h-5" />
            </button>

            {/* 登录/后台 - 仅在 hydration 完成后渲染 */}
            {_hasHydrated && (isAuthenticated ? (
              <Link
                href="/admin"
                className="hidden md:flex items-center gap-1.5 px-4 py-2 bg-blue-600 dark:bg-blue-500
                           text-white dark:text-white text-sm font-medium rounded-lg hover:bg-blue-700 dark:hover:bg-blue-600 transition-colors"
              >
                后台管理
              </Link>
            ) : (
              <Link
                href="/admin/login"
                className="hidden md:flex items-center gap-1.5 px-4 py-2 border border-gray-200 dark:border-neutral-700
                           text-gray-700 dark:text-gray-300 text-sm font-medium rounded-lg hover:bg-gray-50 dark:hover:bg-neutral-800 transition-colors"
              >
                登录
              </Link>
            ))}

            {/* 移动端菜单按钮 */}
            <button
              onClick={() => setMenuOpen(!menuOpen)}
              className="md:hidden p-2 rounded-lg text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-neutral-800"
            >
              {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* 搜索栏（展开/收起） */}
        {searchOpen && (
          <div className="pb-3">
            <form action="/search" method="get">
              <input
                name="q"
                type="text"
                placeholder="搜索文章..."
                autoFocus
                className="w-full px-4 py-2.5 bg-gray-50 dark:bg-neutral-800 border border-gray-200 dark:border-neutral-700 rounded-xl 
                           text-sm text-gray-800 dark:text-gray-100
                           placeholder-gray-400 dark:placeholder-gray-500
                           focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400 focus:border-transparent"
              />
            </form>
          </div>
        )}

        {/* 移动端菜单 */}
        {menuOpen && (
          <nav className="md:hidden pb-4 space-y-1">
            <MobileNavLink href="/" onClick={() => setMenuOpen(false)}>首页</MobileNavLink>
            <MobileNavLink href="/archives" onClick={() => setMenuOpen(false)}>归档</MobileNavLink>
            <MobileNavLink href="/tags" onClick={() => setMenuOpen(false)}>标签</MobileNavLink>
            <MobileNavLink href="/about" onClick={() => setMenuOpen(false)}>关于</MobileNavLink>
            {_hasHydrated && (isAuthenticated ? (
              <MobileNavLink href="/admin" onClick={() => setMenuOpen(false)}>后台管理</MobileNavLink>
            ) : (
              <MobileNavLink href="/admin/login" onClick={() => setMenuOpen(false)}>登录</MobileNavLink>
            ))}
          </nav>
        )}
      </div>
    </header>
  )
}

function NavLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="text-sm font-medium text-gray-600 dark:text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 
                                  transition-colors relative group">
      {children}
      <span className="absolute -bottom-0.5 left-0 w-0 h-0.5 bg-blue-600 dark:bg-blue-400 
                       group-hover:w-full transition-all duration-300" />
    </Link>
  )
}

function MobileNavLink({
  href,
  children,
  onClick,
}: {
  href: string
  children: React.ReactNode
  onClick?: () => void
}) {
  return (
    <Link
      href={href}
      onClick={onClick}
      className="block px-3 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-neutral-800 
                 hover:text-blue-600 dark:hover:text-blue-400 rounded-lg transition-colors"
    >
      {children}
    </Link>
  )
}
