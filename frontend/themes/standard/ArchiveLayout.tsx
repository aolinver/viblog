/**
 * Standard 主题 —— 归档页布局
 * 支持布局配置：侧边栏位置、文章列数
 */
'use client'
import Link from 'next/link'
import type { ArchivePageData, ArchiveLayoutConfig } from '@/lib/theme-types'
import type { Tag } from '@/lib/api'
import { StandardPostCard } from './PostCard'
import { Sidebar } from './Sidebar'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useLayoutConfig } from '@/lib/use-layout-config'

interface ArchiveLayoutProps extends ArchivePageData {
  tags?: Tag[]
}

export function ArchiveLayout({ posts, total, currentPage, totalPages, tags }: ArchiveLayoutProps) {
  const { config } = useLayoutConfig('standard')
  const layout = (config.archive ?? { showSidebar: true, sidebarPosition: 'right', postsPerRow: '2' }) as ArchiveLayoutConfig
  const showSidebar = layout?.showSidebar ?? true
  const sidebarRight = layout?.sidebarPosition !== 'left'
  const postsPerRow = layout?.postsPerRow ?? '2'

  const gridClass =
    postsPerRow === '1'
      ? 'grid-cols-1'
      : postsPerRow === '2'
      ? 'grid-cols-1 sm:grid-cols-2'
      : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'

  const mainContent = (
    <>
      {posts.length === 0 ? (
        <div className="text-center py-16 text-gray-400 dark:text-gray-500">暂无文章</div>
      ) : (
        <div className={`grid gap-5 ${gridClass}`}>
          {posts.map((post) => (
            <StandardPostCard key={post.id} post={post} />
          ))}
        </div>
      )}

      {/* 分页 */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 mt-10">
          {currentPage > 1 && (
            <Link
              href={`/archives?page=${currentPage - 1}`}
              className="flex items-center gap-1 px-4 py-2 rounded-lg text-sm
                         bg-white dark:bg-neutral-900 border border-gray-200 dark:border-neutral-700
                         text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
              上一页
            </Link>
          )}
          <span className="text-sm text-gray-500 dark:text-gray-400 px-3">
            {currentPage} / {totalPages}
          </span>
          {currentPage < totalPages && (
            <Link
              href={`/archives?page=${currentPage + 1}`}
              className="flex items-center gap-1 px-4 py-2 rounded-lg text-sm
                         bg-white dark:bg-neutral-900 border border-gray-200 dark:border-neutral-700
                         text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
            >
              下一页
              <ChevronRight className="w-4 h-4" />
            </Link>
          )}
        </div>
      )}
    </>
  )

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-neutral-950">
      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">文章归档</h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1">共 {total} 篇文章</p>
        </div>

        {showSidebar ? (
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
            {!sidebarRight && (
              <aside className="lg:order-first">
                <Sidebar tags={tags ?? []} />
              </aside>
            )}
            <div className={sidebarRight ? 'lg:col-span-3' : 'col-span-1'}>
              {mainContent}
            </div>
            {sidebarRight && (
              <aside>
                <Sidebar tags={tags ?? []} />
              </aside>
            )}
          </div>
        ) : (
          mainContent
        )}
      </main>
    </div>
  )
}
