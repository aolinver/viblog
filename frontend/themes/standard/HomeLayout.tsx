/**
 * Standard 主题 —— 首页布局
 * 经典博客布局：文章列表 + 侧边栏（位置和列数可配置）
 */
'use client'
import Link from 'next/link'
import type { HomePageData, HomeLayoutConfig } from '@/lib/theme-types'
import { StandardPostCard } from './PostCard'
import { Sidebar } from './Sidebar'
import { useLayoutConfig } from '@/lib/use-layout-config'

interface HomeLayoutProps extends HomePageData {}

export function HomeLayout({ posts, total, tags }: HomeLayoutProps) {
  const { config } = useLayoutConfig('standard')
  const layout = (config.home ?? { showSidebar: true, sidebarPosition: 'right', postsPerRow: '2', showFeatured: true, showTagCloud: true }) as HomeLayoutConfig

  const showSidebar = layout?.showSidebar ?? true
  const sidebarRight = layout?.sidebarPosition !== 'left'
  const postsPerRow = layout?.postsPerRow ?? '2'
  const showFeatured = layout?.showFeatured ?? true
  const showTagCloud = layout?.showTagCloud ?? true

  const featuredPost = posts.find((p) => p.is_featured)
  const regularPosts = posts.filter((p) => !p.is_featured || p !== featuredPost)

  // 根据 postsPerRow 计算 Tailwind 列数
  const gridClass =
    postsPerRow === '1'
      ? 'grid-cols-1'
      : postsPerRow === '2'
      ? 'grid-cols-1 sm:grid-cols-2'
      : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'

  const mainContent = (
    <div className="space-y-8">
      {/* 精选文章大卡片 */}
      {showFeatured && featuredPost && (
        <div>
          <div className="flex items-center gap-2 mb-4">
            <span className="text-xs font-semibold uppercase tracking-wider
                             text-blue-600 dark:text-blue-400
                             bg-blue-50 dark:bg-blue-900/30 px-3 py-1 rounded-full">
              精选推荐
            </span>
          </div>
          <StandardPostCard post={featuredPost} featured />
        </div>
      )}

      {/* 最新文章 */}
      <div>
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg font-bold text-gray-800 dark:text-gray-100">最新文章</h2>
          <span className="text-sm text-gray-400">共 {total} 篇</span>
        </div>

        {regularPosts.length === 0 ? (
          <EmptyState />
        ) : (
          <div className={`grid gap-5 ${gridClass}`}>
            {regularPosts.map((post) => (
              <StandardPostCard key={post.id} post={post} />
            ))}
          </div>
        )}

        {total > 10 && (
          <div className="mt-8 text-center">
            <Link
              href="/archives"
              className="inline-flex items-center gap-2 px-6 py-3
                         bg-white dark:bg-neutral-800
                         border border-gray-200 dark:border-neutral-700
                         text-gray-600 dark:text-gray-300 font-medium rounded-xl
                         hover:bg-gray-50 dark:hover:bg-neutral-700 transition-colors shadow-sm"
            >
              查看全部文章 →
            </Link>
          </div>
        )}
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-neutral-950">
      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {showSidebar && !sidebarRight && (
            <aside className="lg:order-first">
              <Sidebar tags={showTagCloud ? tags : []} />
            </aside>
          )}

          <div className={showSidebar ? 'lg:col-span-3' : 'col-span-1'}>
            {mainContent}
          </div>

          {showSidebar && sidebarRight && (
            <aside>
              <Sidebar tags={showTagCloud ? tags : []} />
            </aside>
          )}
        </div>
      </main>
    </div>
  )
}

function EmptyState() {
  return (
    <div className="text-center py-16">
      <div className="text-5xl mb-4">📝</div>
      <h3 className="text-xl font-semibold text-gray-600 dark:text-gray-300 mb-2">还没有文章</h3>
      <p className="text-gray-400 dark:text-gray-500 mb-6">去后台发布第一篇文章吧</p>
      <Link
        href="/admin"
        className="inline-flex items-center gap-2 px-5 py-2.5
                   bg-blue-600 text-white font-medium rounded-xl
                   hover:bg-blue-700 transition-colors"
      >
        进入后台 →
      </Link>
    </div>
  )
}
