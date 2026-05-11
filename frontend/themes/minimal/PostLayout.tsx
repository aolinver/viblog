'use client'
/**
 * Minimal 主题 —— 文章详情页
 */
import Link from 'next/link'
import type { PostPageData } from '@/lib/theme-types'
import { formatDate } from '@/lib/utils'
import { ArrowLeft } from 'lucide-react'
import { useTheme } from '@/components/theme-provider'

export function PostLayout({ post }: PostPageData) {
  const { getOption } = useTheme()
  const fontStyle = (getOption('fontStyle') as string) || 'serif'
  const fontClass = fontStyle === 'serif' ? 'font-serif' : fontStyle === 'mono' ? 'font-mono' : 'font-sans'

  return (
    <div className={`min-h-screen bg-white dark:bg-black ${fontClass}`}>
      <main className="max-w-3xl mx-auto px-6 py-12">
        {/* 返回 */}
        <Link href="/"
          className="inline-flex items-center gap-1.5 text-xs text-gray-400
                     hover:text-gray-600 dark:hover:text-gray-400 transition-colors mb-10">
          <ArrowLeft className="w-3.5 h-3.5" />
          返回
        </Link>

        <article>
          {/* 标签 */}
          {post.tags && post.tags.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-4">
              {post.tags.map((tag) => (
                <span key={tag.id} className="text-xs text-gray-400 dark:text-neutral-600">#{tag.name}</span>
              ))}
            </div>
          )}

          {/* 标题 */}
          <h1 className={`${fontClass} text-3xl md:text-4xl font-bold text-gray-900 dark:text-gray-100 mb-4 leading-tight`}>
            {post.title}
          </h1>

          {/* 元信息 */}
          <div className="flex items-center gap-4 text-xs text-gray-400 dark:text-neutral-600 mb-10 pb-8
                          border-b border-gray-100 dark:border-neutral-900">
            {post.author && (
              <span>{post.author.nickname || post.author.username}</span>
            )}
            <span>{formatDate(post.published_at || post.created_at)}</span>
            <span>{post.view_count} 次阅读</span>
          </div>

          {/* 封面图 */}
          {post.cover_image && (
            <div className="mb-10 overflow-hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={post.cover_image} alt={post.title}
                className="w-full object-cover max-h-80" />
            </div>
          )}

          {/* 正文 */}
          <div
            className={`${fontClass} prose dark:prose-invert prose-lg max-w-none
                        prose-headings:font-bold
                        prose-a:text-gray-900 dark:prose-a:text-gray-100 prose-a:no-underline hover:prose-a:underline
                        prose-blockquote:border-gray-200 dark:prose-blockquote:border-neutral-800
                        prose-blockquote:text-gray-500 dark:prose-blockquote:text-neutral-500
                        prose-code:bg-gray-50 dark:prose-code:bg-neutral-950
                        prose-code:text-gray-700 dark:prose-code:text-gray-300
                        prose-img:shadow-none`}
            dangerouslySetInnerHTML={{ __html: post.content }}
          />

          {/* 底部 */}
          <div className="mt-16 pt-8 border-t border-gray-100 dark:border-neutral-900 text-center">
            <Link href="/"
              className="text-xs text-gray-400 hover:text-gray-600 dark:hover:text-gray-400 transition-colors">
              ← 返回首页
            </Link>
          </div>
        </article>
      </main>
    </div>
  )
}
