/**
 * Standard 主题 —— 单页布局 (page.tsx)
 *
 * 用于渲染「关于」「联系」等静态页面，风格与文章详情页一致
 * 但更注重内容展示，没有标签/分类等博客特有的元信息
 */
'use client'
import Link from 'next/link'
import type { PagePageData } from '@/lib/theme-types'
import { Calendar, User, ArrowLeft, Home } from 'lucide-react'

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
}

export function PageLayout({ page }: PagePageData) {
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-neutral-950">
      <main className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        {/* 面包屑导航 */}
        <nav className="flex items-center gap-2 text-sm text-gray-400 dark:text-gray-500 mb-6">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
          >
            <Home className="w-3.5 h-3.5" />
            首页
          </Link>
          <span>/</span>
          <span className="text-gray-600 dark:text-gray-300">{page.title}</span>
        </nav>

        <article className="bg-white dark:bg-neutral-900 rounded-2xl shadow-sm
                            border border-gray-100 dark:border-neutral-800 overflow-hidden">
          {/* 封面图 */}
          {page.cover_image && (
            <div className="relative h-56 sm:h-72 overflow-hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={page.cover_image}
                alt={page.title}
                className="w-full h-full object-cover"
              />
            </div>
          )}

          <div className="p-6 md:p-10">
            {/* 标题 */}
            <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 dark:text-gray-100
                           mb-4 leading-tight">
              {page.title}
            </h1>

            {/* 元信息（可选展示） */}
            {(page.author || page.updated_at) && (
              <div className="flex flex-wrap items-center gap-4 text-sm text-gray-400 dark:text-gray-500
                              mb-8 pb-8 border-b border-gray-100 dark:border-neutral-800">
                {page.author && (
                  <div className="flex items-center gap-1.5">
                    <User className="w-4 h-4" />
                    <span className="text-gray-600 dark:text-gray-400">
                      {page.author.nickname || page.author.username}
                    </span>
                  </div>
                )}
                <div className="flex items-center gap-1.5">
                  <Calendar className="w-4 h-4" />
                  <span>更新于 {formatDate(page.updated_at)}</span>
                </div>
              </div>
            )}

            {/* 摘要 */}
            {page.excerpt && (
              <p className="text-lg text-gray-500 dark:text-gray-400 mb-8 italic border-l-4
                            border-blue-200 dark:border-blue-800 pl-4">
                {page.excerpt}
              </p>
            )}

            {/* 页面内容（Markdown 渲染） */}
            <div
              className="prose prose-gray dark:prose-invert prose-lg max-w-none
                         prose-headings:font-bold
                         prose-a:text-blue-600 dark:prose-a:text-blue-400 prose-a:no-underline hover:prose-a:underline
                         prose-code:bg-gray-100 dark:prose-code:bg-neutral-800 prose-code:px-1.5 prose-code:py-0.5
                         prose-code:rounded prose-code:text-sm
                         prose-pre:bg-gray-900 dark:prose-pre:bg-neutral-950
                         prose-blockquote:border-blue-400 dark:prose-blockquote:border-blue-500
                         prose-img:rounded-xl prose-img:shadow-md"
              dangerouslySetInnerHTML={{ __html: page.content }}
            />

            {/* 底部返回 */}
            <div className="mt-12 pt-8 border-t border-gray-100 dark:border-neutral-800">
              <Link
                href="/"
                className="inline-flex items-center gap-2 text-sm text-blue-600 dark:text-blue-400 hover:underline"
              >
                <ArrowLeft className="w-4 h-4" />
                返回首页
              </Link>
            </div>
          </div>
        </article>
      </main>
    </div>
  )
}
