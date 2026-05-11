/**
 * Standard 主题 —— 文章详情页布局 (single.tsx)
 * 侧边栏、作者信息、标签、相关文章均可通过布局配置控制
 */
'use client'
import Link from 'next/link'
import type { PostPageData, PostLayoutConfig } from '@/lib/theme-types'
import { formatDate } from '@/lib/utils'
import { Calendar, Eye, User, Tag as TagIcon, ArrowLeft } from 'lucide-react'
import { useLayoutConfig } from '@/lib/use-layout-config'

export function PostLayout({ post }: PostPageData) {
  const { config } = useLayoutConfig('standard')
  const layout = (config.post ?? { showSidebar: false, showAuthor: true, showTags: true }) as PostLayoutConfig
  const showSidebar = layout?.showSidebar ?? false
  const showAuthor = layout?.showAuthor ?? true
  const showTags = layout?.showTags ?? true

  const mainContent = (
    <article className="bg-white dark:bg-neutral-900 rounded-2xl shadow-sm
                        border border-gray-100 dark:border-neutral-800 overflow-hidden">
      {/* 封面图 */}
      {post.cover_image && (
        <div className="relative h-64 sm:h-80 md:h-96 overflow-hidden">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={post.cover_image}
            alt={post.title}
            className="w-full h-full object-cover"
          />
        </div>
      )}

      <div className="p-6 md:p-10">
        {/* 标签 */}
        {showTags && post.tags && post.tags.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-4">
            {post.tags.map((tag) => (
              <span
                key={tag.id}
                className="inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-full
                           bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400"
              >
                <TagIcon className="w-3 h-3" />
                {tag.name}
              </span>
            ))}
          </div>
        )}

        {/* 标题 */}
        <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 dark:text-gray-100
                       mb-4 leading-tight">
          {post.title}
        </h1>

        {/* 元信息 */}
        {showAuthor && (
          <div className="flex flex-wrap items-center gap-4 text-sm text-gray-400 dark:text-gray-500
                          mb-8 pb-8 border-b border-gray-100 dark:border-neutral-800">
            {post.author && (
              <div className="flex items-center gap-1.5">
                <User className="w-4 h-4" />
                <span className="text-gray-600 dark:text-gray-400">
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
              <span>{post.view_count} 阅读</span>
            </div>
          </div>
        )}

        {/* 文章内容 */}
        <div
          className="prose prose-gray dark:prose-invert prose-lg max-w-none
                     prose-headings:font-bold
                     prose-a:text-blue-600 dark:prose-a:text-blue-400 prose-a:no-underline hover:prose-a:underline
                     prose-code:bg-gray-100 dark:prose-code:bg-neutral-800 prose-code:px-1.5 prose-code:py-0.5
                     prose-code:rounded prose-code:text-sm
                     prose-pre:bg-gray-900 dark:prose-pre:bg-neutral-950
                     prose-blockquote:border-blue-400 dark:prose-blockquote:border-blue-500
                     prose-img:rounded-xl prose-img:shadow-md"
          dangerouslySetInnerHTML={{ __html: post.content }}
        />

        {/* 底部导航 */}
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
  )

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-neutral-950">
      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        {/* 返回按钮 */}
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400
                     hover:text-blue-600 dark:hover:text-blue-400 transition-colors mb-6"
        >
          <ArrowLeft className="w-4 h-4" />
          返回首页
        </Link>

        {showSidebar ? (
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
            <div className="lg:col-span-3">{mainContent}</div>
            <aside>
              {/* TODO: 文章侧边栏小工具 */}
            </aside>
          </div>
        ) : (
          mainContent
        )}
      </main>
    </div>
  )
}
