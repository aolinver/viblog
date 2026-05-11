'use client'
/**
 * Standard 主题 —— 侧边栏组件
 * 支持：博客简介、标签云、快速链接、单页列表（动态）
 */
import Link from 'next/link'
import type { Tag } from '@/lib/api'
import { useTheme } from '@/components/theme-provider'
import { useNavPages } from '@/lib/use-nav-pages'
import { BookOpen, FileText, Tag as TagIcon, Settings } from 'lucide-react'

interface SidebarProps {
  tags?: Tag[]
}

export function Sidebar({ tags }: SidebarProps) {
  const { getOption } = useTheme()
  const { pages: navPages } = useNavPages()

  const siteTitle = (getOption('siteTitle') as string) || 'Viblog'
  const siteDesc = (getOption('siteDescription') as string) || '记录技术与生活'

  return (
    <aside className="space-y-5">
      {/* 博客简介 */}
      <div className="bg-white dark:bg-neutral-900 rounded-2xl p-5 shadow-sm
                      border border-gray-100 dark:border-neutral-800">
        <div className="text-center">
          <div className="w-14 h-14 bg-gradient-to-br from-blue-500 to-blue-700
                          rounded-2xl mx-auto mb-3 flex items-center justify-center
                          text-white text-xl font-bold shadow-md">
            {siteTitle.charAt(0)}
          </div>
          <h3 className="font-bold text-gray-900 dark:text-gray-100 mb-1">{siteTitle}</h3>
          <p className="text-xs text-gray-500 dark:text-gray-500">{siteDesc}</p>
        </div>
      </div>

      {/* 单页列表（仅当有 show_in_nav 的单页时显示） */}
      {navPages.length > 0 && (
        <div className="bg-white dark:bg-neutral-900 rounded-2xl p-5 shadow-sm
                        border border-gray-100 dark:border-neutral-800">
          <h3 className="font-bold text-gray-800 dark:text-gray-100 mb-4 text-sm flex items-center gap-1.5">
            <BookOpen className="w-3.5 h-3.5 text-blue-500" />
            页面
          </h3>
          <ul className="space-y-2">
            {navPages.map((page) => (
              <li key={page.id}>
                <Link
                  href={`/pages/${page.slug}`}
                  className="block text-sm text-gray-600 dark:text-gray-400
                             hover:text-blue-600 dark:hover:text-blue-400
                             hover:translate-x-1 transition-all"
                >
                  📄 {page.title}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* 标签云 */}
      {tags && tags.length > 0 && (
        <div className="bg-white dark:bg-neutral-900 rounded-2xl p-5 shadow-sm
                        border border-gray-100 dark:border-neutral-800">
          <h3 className="font-bold text-gray-800 dark:text-gray-100 mb-4 text-sm flex items-center gap-1.5">
            <TagIcon className="w-3.5 h-3.5 text-blue-500" />
            标签云
          </h3>
          <div className="flex flex-wrap gap-1.5">
            {(tags ?? []).map((tag) => (
              <Link
                key={tag.id}
                href={`/tags?tag=${tag.slug}`}
                className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium
                           bg-gray-100 dark:bg-neutral-800 text-gray-600 dark:text-gray-400
                           hover:bg-blue-50 dark:hover:bg-blue-900/30
                           hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
              >
                {tag.name}
                {tag.post_count != null && (
                  <span className="ml-1 text-gray-400 dark:text-gray-500">({tag.post_count})</span>
                )}
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* 快速链接 */}
      <div className="bg-white dark:bg-neutral-900 rounded-2xl p-5 shadow-sm
                      border border-gray-100 dark:border-neutral-800">
        <h3 className="font-bold text-gray-800 dark:text-gray-100 mb-4 text-sm flex items-center gap-1.5">
          <FileText className="w-3.5 h-3.5 text-blue-500" />
          快速链接
        </h3>
        <ul className="space-y-2">
          {[
            { href: '/archives', label: '📚 文章归档' },
            { href: '/tags', label: '🏷️ 所有标签' },
            { href: '/admin', label: '⚙️ 管理后台' },
          ].map((link) => (
            <li key={link.href}>
              <Link
                href={link.href}
                className="block text-sm text-gray-600 dark:text-gray-400
                           hover:text-blue-600 dark:hover:text-blue-400
                           hover:translate-x-1 transition-all"
              >
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </aside>
  )
}
