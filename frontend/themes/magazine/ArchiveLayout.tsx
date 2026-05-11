/**
 * Magazine 主题 —— 归档页
 */
import Link from 'next/link'
import type { ArchivePageData } from '@/lib/theme-types'
import type { Post } from '@/lib/api'
import { formatDate } from '@/lib/utils'
import { ChevronLeft, ChevronRight, Calendar, Eye } from 'lucide-react'

export function ArchiveLayout({ posts, total, currentPage, totalPages }: ArchivePageData) {
  return (
    <div className="min-h-screen bg-gray-100 dark:bg-neutral-950">
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex items-center gap-3 mb-6">
          <h1 className="text-3xl font-black text-gray-900 dark:text-gray-100">文章归档</h1>
          <span className="text-sm text-gray-400 bg-white dark:bg-neutral-900
                           border border-gray-200 dark:border-neutral-700 px-3 py-1">
            共 {total} 篇
          </span>
        </div>

        {posts.length === 0 ? (
          <div className="text-center py-16 text-gray-400">暂无文章</div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {posts.map((post) => (
              <MagazineArchiveCard key={post.id} post={post} />
            ))}
          </div>
        )}

        {totalPages > 1 && (
          <div className="flex items-center justify-center gap-2 mt-8">
            {currentPage > 1 && (
              <Link href={`/archives?page=${currentPage - 1}`}
                className="flex items-center gap-1 px-4 py-2 text-sm font-semibold
                           bg-white dark:bg-neutral-900 border border-gray-300 dark:border-neutral-700
                           text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-neutral-800">
                <ChevronLeft className="w-4 h-4" />上一页
              </Link>
            )}
            <span className="text-sm text-gray-500 px-3">{currentPage} / {totalPages}</span>
            {currentPage < totalPages && (
              <Link href={`/archives?page=${currentPage + 1}`}
                className="flex items-center gap-1 px-4 py-2 text-sm font-semibold
                           bg-white dark:bg-neutral-900 border border-gray-300 dark:border-neutral-700
                           text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-neutral-800">
                下一页<ChevronRight className="w-4 h-4" />
              </Link>
            )}
          </div>
        )}
      </main>
    </div>
  )
}

function MagazineArchiveCard({ post }: { post: Post }) {
  return (
    <Link href={`/post/${post.slug}`}
      className="group flex bg-white dark:bg-neutral-900
                 border border-gray-200 dark:border-neutral-800
                 hover:shadow-md transition-shadow overflow-hidden">
      {post.cover_image && (
        /* eslint-disable-next-line @next/next/no-img-element */
        <img src={post.cover_image} alt={post.title}
          className="w-24 h-full object-cover shrink-0 group-hover:scale-105 transition-transform duration-300" />
      )}
      <div className="p-4 flex flex-col justify-between min-h-[90px]">
        <h3 className="font-bold text-sm text-gray-900 dark:text-gray-100 leading-snug
                       group-hover:text-red-600 dark:group-hover:text-red-400 transition-colors line-clamp-2">
          {post.title}
        </h3>
        <div className="flex items-center gap-2 text-xs text-gray-400 mt-2">
          <Calendar className="w-3 h-3" />
          <span>{formatDate(post.published_at || post.created_at)}</span>
          <Eye className="w-3 h-3 ml-1" />
          <span>{post.view_count}</span>
        </div>
      </div>
    </Link>
  )
}
