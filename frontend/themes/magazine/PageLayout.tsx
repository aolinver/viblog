/**
 * Magazine 主题 —— 单页布局
 *
 * 杂志风格：大标题横幅 + 内容全宽展示，带强调色装饰
 */
'use client'
import Link from 'next/link'
import type { PagePageData } from '@/lib/theme-types'
import { Calendar, User, ArrowLeft, ChevronRight } from 'lucide-react'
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
  const accentColor = (getOption('accentColor') as string) || '#dc2626'

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-neutral-950">
      {/* 页面英雄区 */}
      <div
        className="relative overflow-hidden"
        style={{ background: `linear-gradient(135deg, ${accentColor}22 0%, ${accentColor}08 100%)` }}
      >
        {/* 封面图背景 */}
        {page.cover_image && (
          <div className="absolute inset-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={page.cover_image}
              alt={page.title}
              className="w-full h-full object-cover opacity-20"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-transparent to-gray-50 dark:to-neutral-950" />
          </div>
        )}

        <div className="relative max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-16 pb-8">
          {/* 面包屑 */}
          <div className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400 mb-6">
            <Link href="/" className="hover:underline">首页</Link>
            <ChevronRight className="w-3.5 h-3.5" />
            <span className="font-medium text-gray-700 dark:text-gray-200">{page.title}</span>
          </div>

          {/* 顶部强调线 */}
          <div className="w-12 h-1 rounded-full mb-4" style={{ backgroundColor: accentColor }} />

          {/* 标题 */}
          <h1 className="text-4xl sm:text-5xl font-bold text-gray-900 dark:text-gray-100 leading-tight mb-4">
            {page.title}
          </h1>

          {/* 摘要 */}
          {page.excerpt && (
            <p className="text-lg text-gray-500 dark:text-gray-400 max-w-2xl mb-6">
              {page.excerpt}
            </p>
          )}

          {/* 元信息 */}
          <div className="flex flex-wrap items-center gap-4 text-sm text-gray-400 dark:text-gray-500">
            {page.author && (
              <div className="flex items-center gap-1.5">
                <User className="w-4 h-4" />
                <span>{page.author.nickname || page.author.username}</span>
              </div>
            )}
            <div className="flex items-center gap-1.5">
              <Calendar className="w-4 h-4" />
              <span>更新于 {formatDate(page.updated_at)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* 正文区 */}
      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="bg-white dark:bg-neutral-900 rounded-xl border border-gray-100 dark:border-neutral-800
                        shadow-sm p-6 md:p-12">
          {/* 内容 */}
          <div
            className="prose prose-gray dark:prose-invert prose-lg max-w-none
                       prose-headings:font-bold
                       prose-a:no-underline hover:prose-a:underline
                       prose-code:bg-gray-100 dark:prose-code:bg-neutral-800 prose-code:px-1.5 prose-code:py-0.5
                       prose-code:rounded prose-code:text-sm
                       prose-pre:bg-gray-900 dark:prose-pre:bg-neutral-950
                       prose-img:rounded-xl prose-img:shadow-md"
            style={{ '--tw-prose-links': accentColor } as React.CSSProperties}
            dangerouslySetInnerHTML={{ __html: page.content }}
          />

          {/* 底部返回 */}
          <div className="mt-12 pt-8 border-t border-gray-100 dark:border-neutral-800">
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-sm font-medium hover:underline"
              style={{ color: accentColor }}
            >
              <ArrowLeft className="w-4 h-4" />
              返回首页
            </Link>
          </div>
        </div>
      </main>
    </div>
  )
}
