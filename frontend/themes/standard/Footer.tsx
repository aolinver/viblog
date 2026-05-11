'use client'
/**
 * Standard 主题 —— Footer 组件
 * 页脚链接：固定链接 + 动态单页（show_in_nav=true）
 * 布局配置：showCopyright / showStats / columns
 */
import Link from 'next/link'
import { useTheme } from '@/components/theme-provider'
import { useNavPages } from '@/lib/use-nav-pages'
import { useLayoutConfig } from '@/lib/use-layout-config'

export function Footer() {
  const { getOption } = useTheme()
  const { pages: navPages } = useNavPages()
  const footerText = (getOption('footerText') as string) || '© 2026 Viblog · Powered by Go + Next.js'

  // 读取布局配置
  const { config: layoutConfig } = useLayoutConfig('standard')
  const footerLayout = layoutConfig.footer ?? { columns: '3', showCopyright: true, showStats: false }
  const columns = parseInt(footerLayout.columns ?? '3', 10)
  const showCopyright = footerLayout.showCopyright ?? true
  const showStats = footerLayout.showStats ?? false

  const footerLinks = [
    { href: '/', label: '首页' },
    { href: '/archives', label: '归档' },
    ...navPages.map((p) => ({ href: `/pages/${p.slug}`, label: p.title })),
  ]

  // 链接列
  const linkColumn = (
    <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-sm text-gray-400 dark:text-gray-500">
      {footerLinks.map((link) => (
        <Link
          key={link.href}
          href={link.href}
          className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors cursor-pointer"
        >
          {link.label}
        </Link>
      ))}
    </div>
  )

  return (
    <footer className="mt-16 bg-white dark:bg-neutral-900 border-t border-gray-100 dark:border-neutral-800">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {columns > 1 ? (
          // 多列布局
          <div className={`grid grid-cols-1 sm:grid-cols-${Math.min(columns, 4)} gap-8 mb-8`}>
            <div>
              <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">导航</h3>
              <div className="space-y-2">
                {footerLinks.slice(0, 5).map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    className="block text-sm text-gray-400 dark:text-gray-500 hover:text-blue-600 dark:hover:text-blue-400 transition-colors cursor-pointer"
                  >
                    {link.label}
                  </Link>
                ))}
              </div>
            </div>
            {columns >= 3 && (
              <div>
                <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">关于</h3>
                <div className="space-y-2">
                  {footerLinks.slice(5).map((link) => (
                    <Link
                      key={link.href}
                      href={link.href}
                      className="block text-sm text-gray-400 dark:text-gray-500 hover:text-blue-600 dark:hover:text-blue-400 transition-colors cursor-pointer"
                    >
                      {link.label}
                    </Link>
                  ))}
                </div>
              </div>
            )}
            {columns >= 2 && (
              <div>
                <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">联系</h3>
                <div className="space-y-2 text-sm text-gray-400 dark:text-gray-500">
                  <p>邮箱：contact@example.com</p>
                  <p>地址：北京市海淀区</p>
                </div>
              </div>
            )}
          </div>
        ) : (
          // 单列布局：横向链接
          <div className="mb-6">{linkColumn}</div>
        )}

        {/* 底部信息 */}
        <div className="border-t border-gray-100 dark:border-neutral-800 pt-6 flex flex-col sm:flex-row items-center justify-between gap-3">
          {showCopyright && (
            <p className="text-sm text-gray-400 dark:text-gray-500">{footerText}</p>
          )}
          {showStats && (
            <div className="flex items-center gap-4 text-xs text-gray-400 dark:text-gray-600">
              <span>文章统计</span>
            </div>
          )}
          {!showCopyright && !showStats && (
            <div className="flex items-center gap-4 text-xs text-gray-400 dark:text-gray-600">
              <span>Viblog · Go + Next.js</span>
            </div>
          )}
        </div>
      </div>
    </footer>
  )
}
