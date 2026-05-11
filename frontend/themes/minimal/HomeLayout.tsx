'use client'
/**
 * Minimal 主题 —— 首页
 * 全宽无侧边栏，文章以纵向列表呈现，大标题 + 日期 + 摘要
 */
import Link from 'next/link'
import type { HomePageData } from '@/lib/theme-types'
import type { Post } from '@/lib/api'
import { formatDate } from '@/lib/utils'
import { useTheme } from '@/components/theme-provider'

export function HomeLayout({ posts, total }: HomePageData) {
  const { getOption } = useTheme()
  const fontStyle = (getOption('fontStyle') as string) || 'serif'
  const showDate = getOption('showDate') !== false
  const headerQuote = (getOption('headerQuote') as string) || ''

  const fontClass = fontStyle === 'serif' ? 'font-serif' : fontStyle === 'mono' ? 'font-mono' : 'font-sans'

  return (
    <div className={`min-h-screen bg-white dark:bg-black ${fontClass}`}>
      <main className="max-w-3xl mx-auto px-6 py-12">
        {/* 页头引言 */}
        {headerQuote && (
          <p className="text-sm text-gray-400 dark:text-gray-600 italic mb-10 text-center">
            「{headerQuote}」
          </p>
        )}

        {/* 文章列表 */}
        {posts.length === 0 ? (
          <div className="text-center py-16">
            <p className="text-gray-300 dark:text-gray-700 mb-4">尚未发布任何文章</p>
            <Link href="/admin" className="text-sm text-gray-400 hover:text-gray-600 dark:hover:text-gray-400 underline">
              进入后台发布 →
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-gray-100 dark:divide-neutral-900">
            {posts.map((post) => (
              <MinimalPostItem key={post.id} post={post} showDate={showDate} fontClass={fontClass} />
            ))}
          </div>
        )}

        {total > 10 && (
          <div className="mt-10 text-center">
            <Link href="/archives"
              className="text-sm text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 transition-colors underline-offset-4 hover:underline">
              查看所有 {total} 篇文章 →
            </Link>
          </div>
        )}
      </main>
    </div>
  )
}

function MinimalPostItem({ post, showDate, fontClass }: {
  post: Post
  showDate: boolean
  fontClass: string
}) {
  return (
    <Link href={`/post/${post.slug}`} className="group block py-8">
      <div className="flex items-start gap-6">
        {/* 日期竖排 */}
        {showDate && (
          <div className="hidden sm:flex flex-col items-center text-center min-w-[48px] shrink-0 mt-1">
            <span className="text-xl font-bold text-gray-200 dark:text-neutral-800 leading-none">
              {new Date(post.published_at || post.created_at).getDate().toString().padStart(2, '0')}
            </span>
            <span className="text-xs text-gray-300 dark:text-neutral-700 uppercase mt-0.5">
              {new Date(post.published_at || post.created_at).toLocaleString('zh-CN', { month: 'short' })}
            </span>
          </div>
        )}
        <div className="flex-1">
          <h2 className={`${fontClass} text-xl font-bold text-gray-900 dark:text-gray-100
                           group-hover:text-gray-600 dark:group-hover:text-gray-400
                           transition-colors mb-2 leading-snug`}>
            {post.title}
          </h2>
          {post.excerpt && (
            <p className="text-sm text-gray-500 dark:text-gray-500 leading-relaxed line-clamp-2 mb-3">
              {post.excerpt}
            </p>
          )}
          <div className="flex items-center gap-3 text-xs text-gray-300 dark:text-neutral-700">
            {showDate && (
              <span className="sm:hidden">{formatDate(post.published_at || post.created_at)}</span>
            )}
            {post.tags?.slice(0, 3).map((tag) => (
              <span key={tag.id} className="text-gray-400 dark:text-neutral-600">#{tag.name}</span>
            ))}
          </div>
        </div>
      </div>
    </Link>
  )
}
