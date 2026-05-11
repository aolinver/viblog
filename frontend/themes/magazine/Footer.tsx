'use client'
/**
 * Magazine 主题 —— Footer
 */
import Link from 'next/link'
import { useTheme } from '@/components/theme-provider'

export function Footer() {
  const { getOption } = useTheme()
  const siteTitle = (getOption('siteTitle') as string) || 'Viblog'
  const accentColor = (getOption('accentColor') as string) || '#dc2626'

  return (
    <footer className="bg-neutral-900 dark:bg-black text-white mt-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-8">
          {/* 品牌 */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <div
                className="h-8 w-8 flex items-center justify-center rounded font-black text-white"
                style={{ backgroundColor: accentColor }}
              >
                {siteTitle.charAt(0)}
              </div>
              <span className="font-black text-lg">{siteTitle}</span>
            </div>
            <p className="text-sm text-gray-400 leading-relaxed">
              记录技术与生活，分享知识与见解。
            </p>
          </div>

          {/* 快速链接 */}
          <div>
            <h4 className="font-bold text-sm uppercase tracking-wider text-gray-400 mb-4">快速导航</h4>
            <ul className="space-y-2">
              {[
                { href: '/', label: '首页' },
                { href: '/archives', label: '文章归档' },
                { href: '/tags', label: '标签' },
                { href: '/about', label: '关于' },
              ].map((link) => (
                <li key={link.href}>
                  <Link href={link.href}
                    className="text-sm text-gray-400 hover:text-white transition-colors">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* 管理 */}
          <div>
            <h4 className="font-bold text-sm uppercase tracking-wider text-gray-400 mb-4">管理</h4>
            <ul className="space-y-2">
              {[
                { href: '/admin', label: '管理后台' },
                { href: '/admin/themes', label: '主题管理' },
              ].map((link) => (
                <li key={link.href}>
                  <Link href={link.href}
                    className="text-sm text-gray-400 hover:text-white transition-colors">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="border-t border-neutral-800 pt-6 text-center text-xs text-gray-500">
          <p>© 2026 {siteTitle} · Powered by Go + Next.js</p>
        </div>
      </div>
    </footer>
  )
}
