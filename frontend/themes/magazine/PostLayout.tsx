/**
 * Magazine 主题 —— 文章详情页
 * 全宽内容 + 左侧竖线装饰 + 顶部分类醒目标签
 */
import Link from 'next/link'
import type { PostPageData } from '@/lib/theme-types'
import { formatDate } from '@/lib/utils'
import { Calendar, Eye, User, ArrowLeft, Tag as TagIcon } from 'lucide-react'

export function PostLayout({ post }: PostPageData) {
  return (
    <div className="min-h-screen bg-gray-100 dark:bg-neutral-950">
      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* 面包屑 */}
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider
                     text-gray-500 dark:text-gray-400 hover:text-red-600 dark:hover:text-red-400
                     transition-colors mb-6"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          返回首页
        </Link>

        <article>
          {/* 封面图 */}
          {post.cover_image && (
            <div className="relative h-64 sm:h-80 md:h-[420px] overflow-hidden mb-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={post.cover_image}
                alt={post.title}
                className="w-full h-full object-cover"
              />
            </div>
          )}

          {/* 文章头部 */}
          <div className="bg-white dark:bg-neutral-900 border border-gray-200 dark:border-neutral-800
                          border-t-0 px-6 md:px-10 py-8">
            {/* 分类标签 */}
            {post.tags && post.tags.length > 0 && (
              <div className="flex flex-wrap gap-2 mb-4">
                {post.tags.map((tag) => (
                  <span
                    key={tag.id}
                    className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider
                               text-white bg-red-600 px-3 py-1"
                  >
                    <TagIcon className="w-3 h-3" />
                    {tag.name}
                  </span>
                ))}
              </div>
            )}

            {/* 标题 */}
            <h1 className="text-3xl sm:text-4xl font-black text-gray-900 dark:text-gray-100 mb-4 leading-tight">
              {post.title}
            </h1>

            {/* 元信息条 */}
            <div className="flex flex-wrap items-center gap-4 text-sm text-gray-500 dark:text-gray-400
                            pb-6 mb-6 border-b-2 border-red-600 dark:border-red-700">
              {post.author && (
                <div className="flex items-center gap-1.5">
                  <User className="w-4 h-4" />
                  <span className="font-semibold text-gray-700 dark:text-gray-300">
                    {post.author.nickname || post.author.username}
                  </span>
                </div>
              )}
              <div className="flex items-center gap-1.5">
                <Calendar className="w-4 h-4" />
                <span>{formatDate(post.published_at || post.created_at)}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Eye className="w-4 h-4" />
                <span>{post.view_count} 次阅读</span>
              </div>
            </div>

            {/* 正文 */}
            <div
              className="prose dark:prose-invert prose-lg max-w-none
                         prose-headings:font-black
                         prose-a:text-red-600 dark:prose-a:text-red-400 prose-a:no-underline hover:prose-a:underline
                         prose-code:bg-gray-100 dark:prose-code:bg-neutral-800
                         prose-code:px-1.5 prose-code:py-0.5 prose-code:rounded prose-code:text-sm
                         prose-pre:bg-neutral-950 dark:prose-pre:bg-neutral-950
                         prose-blockquote:border-red-500 dark:prose-blockquote:border-red-600
                         prose-blockquote:bg-red-50 dark:prose-blockquote:bg-red-900/10
                         prose-img:rounded prose-img:shadow-md"
              dangerouslySetInnerHTML={{ __html: post.content }}
            />

            {/* 底部 */}
            <div className="mt-10 pt-6 border-t border-gray-200 dark:border-neutral-800">
              <Link
                href="/"
                className="inline-flex items-center gap-2 text-sm font-semibold
                           text-red-600 dark:text-red-400 hover:underline"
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
