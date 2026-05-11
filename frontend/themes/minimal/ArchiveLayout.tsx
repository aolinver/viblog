'use client'
/**
 * Minimal 主题 —— 归档页
 */
import Link from 'next/link'
import type { ArchivePageData } from '@/lib/theme-types'
import type { Post } from '@/lib/api'
import { formatDate } from '@/lib/utils'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useTheme } from '@/components/theme-provider'

export function ArchiveLayout({ posts, total, currentPage, totalPages }: ArchivePageData) {
  const { getOption } = useTheme()
  const fontStyle = (getOption('fontStyle') as string) || 'serif'
  const fontClass = fontStyle === 'serif' ? 'font-serif' : fontStyle === 'mono' ? 'font-mono' : 'font-sans'

  return (
    <div className={`min-h-screen bg-white dark:bg-black ${fontClass}`}>
      <main className="max-w-3xl mx-auto px-6 py-12">
        <div className="mb-10">
          <h1 className={`${fontClass} text-3xl font-bold text-gray-900 dark:text-gray-100`}>文章归档</h1>
          <p className="text-sm text-gray-400 dark:text-neutral-600 mt-1">共 {total} 篇</p>
        </div>

        {posts.length === 0 ? (
          <div className="text-center py-16 text-gray-300 dark:text-neutral-700">暂无文章</div>
        ) : (
          <div className="divide-y divide-gray-100 dark:divide-neutral-900">
            {posts.map((post) => (
              <MinimalListItem key={post.id} post={post} fontClass={fontClass} />
            ))}
          </div>
        )}

        {totalPages > 1 && (
          <div className="flex items-center justify-center gap-4 mt-10 text-sm text-gray-400">
            {currentPage > 1 && (
              <Link href={`/archives?page=${currentPage - 1}`}
                className="flex items-center gap-1 hover:text-gray-700 dark:hover:text-gray-300 transition-colors">
                <ChevronLeft className="w-4 h-4" /> 上一页
              </Link>
            )}
            <span className="text-gray-300 dark:text-neutral-700">{currentPage} / {totalPages}</span>
            {currentPage < totalPages && (
              <Link href={`/archives?page=${currentPage + 1}`}
                className="flex items-center gap-1 hover:text-gray-700 dark:hover:text-gray-300 transition-colors">
                下一页 <ChevronRight className="w-4 h-4" />
              </Link>
            )}
          </div>
        )}
      </main>
    </div>
  )
}

function MinimalListItem({ post, fontClass }: { post: Post; fontClass: string }) {
  return (
    <Link href={`/post/${post.slug}`} className="group flex items-baseline justify-between py-5 gap-4">
      <h3 className={`${fontClass} text-base font-medium text-gray-800 dark:text-gray-200
                      group-hover:text-gray-500 dark:group-hover:text-gray-500 transition-colors`}>
        {post.title}
      </h3>
      <span className="text-xs text-gray-300 dark:text-neutral-700 whitespace-nowrap shrink-0">
        {formatDate(post.published_at || post.created_at)}
      </span>
    </Link>
  )
}
