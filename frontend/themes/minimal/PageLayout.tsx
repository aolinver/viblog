/**
 * Minimal 主题 —— 单页布局
 *
 * 极简风格：纯排版，无装饰，专注内容阅读
 */
'use client'
import Link from 'next/link'
import type { PagePageData } from '@/lib/theme-types'
import { ArrowLeft } from 'lucide-react'
import { useTheme } from '@/components/theme-provider'

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
}

export function PageLayout({ page }: PagePageData) {
  const { getOption } = useTheme()
  const fontStyle = (getOption('fontStyle') as string) || 'serif'

  const fontClass =
    fontStyle === 'serif'
      ? 'font-serif'
      : fontStyle === 'mono'
      ? 'font-mono'
      : 'font-sans'

  return (
    <div className={`min-h-screen bg-white dark:bg-neutral-950 ${fontClass}`}>
      <main className="max-w-2xl mx-auto px-4 sm:px-6 py-16">
        {/* 返回链接 */}
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm text-gray-400 dark:text-gray-500
                     hover:text-gray-700 dark:hover:text-gray-200 transition-colors mb-12"
        >
          <ArrowLeft className="w-4 h-4" />
          首页
        </Link>

        {/* 封面图 */}
        {page.cover_image && (
          <div className="mb-10 rounded-lg overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={page.cover_image}
              alt={page.title}
              className="w-full object-cover max-h-72"
            />
          </div>
        )}

        {/* 页面标题 */}
        <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 dark:text-gray-100
                       leading-tight mb-4 tracking-tight">
          {page.title}
        </h1>

        {/* 元信息 */}
        <div className="text-sm text-gray-400 dark:text-gray-500 mb-10 space-x-3">
          {page.author && (
            <span>{page.author.nickname || page.author.username}</span>
          )}
          <span>·</span>
          <span>更新于 {formatDate(page.updated_at)}</span>
        </div>

        {/* 摘要 */}
        {page.excerpt && (
          <p className="text-base text-gray-500 dark:text-gray-400 mb-8 pb-8
                        border-b border-gray-100 dark:border-neutral-800 italic">
            {page.excerpt}
          </p>
        )}

        {/* 正文 */}
        <div
          className="prose dark:prose-invert prose-lg max-w-none
                     prose-headings:font-bold prose-headings:tracking-tight
                     prose-a:text-gray-900 dark:prose-a:text-gray-100 prose-a:underline
                     prose-code:text-sm prose-code:bg-gray-100 dark:prose-code:bg-neutral-800
                     prose-code:px-1.5 prose-code:py-0.5 prose-code:rounded
                     prose-pre:bg-gray-950 dark:prose-pre:bg-neutral-900
                     prose-blockquote:border-l-gray-300 dark:prose-blockquote:border-l-neutral-700
                     prose-img:rounded-md"
          dangerouslySetInnerHTML={{ __html: page.content }}
        />

        {/* 底部分隔线 + 返回 */}
        <div className="mt-16 pt-8 border-t border-gray-100 dark:border-neutral-800">
          <Link
            href="/"
            className="text-sm text-gray-500 dark:text-gray-400 hover:text-gray-900
                       dark:hover:text-gray-100 transition-colors inline-flex items-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            返回首页
          </Link>
        </div>
      </main>
    </div>
  )
}
