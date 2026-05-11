'use client'
/**
 * Minimal 主题 —— Footer
 */
import Link from 'next/link'
import { useTheme } from '@/components/theme-provider'

export function Footer() {
  const { getOption } = useTheme()
  const siteTitle = (getOption('siteTitle') as string) || 'Viblog'
  const fontStyle = (getOption('fontStyle') as string) || 'serif'
  const fontClass = fontStyle === 'serif' ? 'font-serif' : fontStyle === 'mono' ? 'font-mono' : 'font-sans'

  return (
    <footer className="border-t border-gray-100 dark:border-neutral-900 mt-20">
      <div className="max-w-3xl mx-auto px-6 py-8 flex flex-col md:flex-row items-center justify-between gap-4">
        <span className={`${fontClass} text-sm font-medium text-gray-400 dark:text-gray-600`}>{siteTitle}</span>
        <p className="text-xs text-gray-300 dark:text-gray-700">© 2026 · Powered by Go + Next.js</p>
        <div className="flex gap-4 text-xs text-gray-400 dark:text-gray-600">
          <Link href="/about" className="hover:text-gray-600 dark:hover:text-gray-400 transition-colors">关于</Link>
          <Link href="/admin" className="hover:text-gray-600 dark:hover:text-gray-400 transition-colors">后台</Link>
        </div>
      </div>
    </footer>
  )
}
