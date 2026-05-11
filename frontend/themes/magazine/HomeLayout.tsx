'use client'
/**
 * Magazine 主题 —— 首页布局
 * 杂志式：头条大图 + 热门文章横排 + 标签云 + 文章网格
 */

import Link from 'next/link'
import type { HomePageData } from '@/lib/theme-types'
import type { Post, Tag } from '@/lib/api'
import { formatDate } from '@/lib/utils'
import { Calendar, Eye, Tag as TagIcon, TrendingUp } from 'lucide-react'
import { useTheme } from '@/components/theme-provider'

export function HomeLayout({ posts, total, tags }: HomePageData) {
  const { getOption } = useTheme()
  const gridCols = (getOption('gridColumns') as string) || '3'
  const heroCount = parseInt((getOption('heroPostCount') as string) || '1', 10)
  const showCategory = getOption('showCategory') !== false

  const heroPosts = posts.slice(0, heroCount)
  const gridPosts = posts.slice(heroCount)

  const gridColsClass: Record<string, string> = {
    '2': 'grid-cols-1 sm:grid-cols-2',
    '3': 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3',
    '4': 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4',
  }

  return (
    <div className="min-h-screen bg-gray-100 dark:bg-neutral-950">
      {/* 头条区域 */}
      {heroPosts.length > 0 && (
        <section className="bg-white dark:bg-neutral-900 border-b border-gray-200 dark:border-neutral-800">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
            {heroCount === 1 ? (
              <HeroCard post={heroPosts[0]} showCategory={showCategory} />
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {heroPosts.map((post) => (
                  <HeroCard key={post.id} post={post} showCategory={showCategory} compact />
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* 主内容 */}
          <div className="lg:col-span-3">
            <div className="flex items-center gap-2 mb-5">
              <TrendingUp className="w-4 h-4 text-red-600 dark:text-red-400" />
              <h2 className="font-black text-sm uppercase tracking-wider text-gray-900 dark:text-gray-100">
                最新文章
              </h2>
              <div className="flex-1 h-px bg-gray-200 dark:bg-neutral-700 ml-1" />
              <span className="text-xs text-gray-400">共 {total} 篇</span>
            </div>

            {gridPosts.length === 0 ? (
              <div className="text-center py-12 text-gray-400">
                <p className="text-4xl mb-3">📰</p>
                <p>暂无文章，去后台发布吧</p>
              </div>
            ) : (
              <div className={`grid gap-4 ${gridColsClass[gridCols] ?? gridColsClass['3']}`}>
                {gridPosts.map((post) => (
                  <MagazineCard key={post.id} post={post} showCategory={showCategory} />
                ))}
              </div>
            )}

            {total > 10 && (
              <div className="mt-8 text-center">
                <Link
                  href="/archives"
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold
                             bg-white dark:bg-neutral-900 border border-gray-300 dark:border-neutral-700
                             text-gray-700 dark:text-gray-300
                             hover:bg-gray-50 dark:hover:bg-neutral-800 transition-colors shadow-sm"
                >
                  查看全部文章 →
                </Link>
              </div>
            )}
          </div>

          {/* 侧边栏 */}
          <aside className="space-y-5">
            {/* 标签云 */}
            {tags.length > 0 && (
              <div className="bg-white dark:bg-neutral-900 border border-gray-200 dark:border-neutral-800 p-5">
                <h3 className="font-black text-xs uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-4
                               flex items-center gap-2">
                  <TagIcon className="w-3.5 h-3.5" />
                  热门标签
                </h3>
                <div className="flex flex-wrap gap-2">
                  {tags.map((tag) => (
                    <Link
                      key={tag.id}
                      href={`/tags?tag=${tag.slug}`}
                      className="inline-flex items-center px-2.5 py-1 text-xs font-medium
                                 bg-gray-100 dark:bg-neutral-800 text-gray-700 dark:text-gray-300
                                 hover:bg-red-50 dark:hover:bg-red-900/20
                                 hover:text-red-600 dark:hover:text-red-400 transition-colors"
                    >
                      {tag.name}
                      {tag.post_count != null && (
                        <span className="ml-1 text-gray-400">({tag.post_count})</span>
                      )}
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {/* 近期文章 */}
            {posts.length > 3 && (
              <div className="bg-white dark:bg-neutral-900 border border-gray-200 dark:border-neutral-800 p-5">
                <h3 className="font-black text-xs uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-4">
                  近期文章
                </h3>
                <div className="space-y-3">
                  {posts.slice(0, 5).map((post, i) => (
                    <Link key={post.id} href={`/post/${post.slug}`}
                      className="flex items-start gap-3 group">
                      <span className="text-2xl font-black text-gray-200 dark:text-neutral-700
                                       group-hover:text-red-400 transition-colors leading-none mt-0.5">
                        {String(i + 1).padStart(2, '0')}
                      </span>
                      <div>
                        <p className="text-sm font-semibold text-gray-800 dark:text-gray-200
                                      group-hover:text-red-600 dark:group-hover:text-red-400
                                      transition-colors line-clamp-2 leading-snug">
                          {post.title}
                        </p>
                        <p className="text-xs text-gray-400 mt-0.5">
                          {formatDate(post.published_at || post.created_at)}
                        </p>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </aside>
        </div>
      </div>
    </div>
  )
}

// ── 头条卡片 ──────────────────────────────────────────────
function HeroCard({ post, showCategory, compact = false }: {
  post: Post
  showCategory: boolean
  compact?: boolean
}) {
  return (
    <Link href={`/post/${post.slug}`} className="group block relative overflow-hidden">
      <div className={`relative ${compact ? 'h-56' : 'h-72 md:h-96'} bg-gray-200 dark:bg-neutral-800 overflow-hidden`}>
        {post.cover_image ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={post.cover_image}
            alt={post.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-gray-400 dark:text-neutral-600">
            <span className="text-6xl">📰</span>
          </div>
        )}
        {/* 渐变遮罩 */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />

        {/* 覆盖内容 */}
        <div className="absolute bottom-0 left-0 right-0 p-5">
          {showCategory && post.tags && post.tags.length > 0 && (
            <span className="inline-block text-xs font-bold uppercase tracking-wider
                             text-white bg-red-600 px-2.5 py-1 mb-2">
              {post.tags[0].name}
            </span>
          )}
          <h2 className={`font-black text-white leading-tight mb-2
                          ${compact ? 'text-xl' : 'text-2xl md:text-3xl'}`}>
            {post.title}
          </h2>
          <div className="flex items-center gap-3 text-xs text-gray-300">
            <span className="flex items-center gap-1">
              <Calendar className="w-3 h-3" />
              {formatDate(post.published_at || post.created_at)}
            </span>
            <span className="flex items-center gap-1">
              <Eye className="w-3 h-3" />
              {post.view_count}
            </span>
          </div>
        </div>
      </div>
    </Link>
  )
}

// ── 杂志网格卡片 ──────────────────────────────────────────
function MagazineCard({ post, showCategory }: { post: Post; showCategory: boolean }) {
  return (
    <Link href={`/post/${post.slug}`} className="group block bg-white dark:bg-neutral-900
               border border-gray-200 dark:border-neutral-800 hover:shadow-md transition-shadow">
      {/* 图片区 */}
      <div className="relative h-40 bg-gray-100 dark:bg-neutral-800 overflow-hidden">
        {post.cover_image ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={post.cover_image}
            alt={post.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-gray-300 dark:text-neutral-600">
            <span className="text-4xl">📄</span>
          </div>
        )}
        {showCategory && post.tags && post.tags.length > 0 && (
          <span className="absolute top-2 left-2 text-xs font-bold uppercase text-white bg-red-600 px-2 py-0.5">
            {post.tags[0].name}
          </span>
        )}
      </div>

      {/* 内容区 */}
      <div className="p-4">
        <h3 className="font-bold text-sm text-gray-900 dark:text-gray-100 leading-snug
                       group-hover:text-red-600 dark:group-hover:text-red-400
                       transition-colors line-clamp-2 mb-2">
          {post.title}
        </h3>
        <div className="flex items-center gap-2 text-xs text-gray-400">
          <span>{formatDate(post.published_at || post.created_at)}</span>
          <span>·</span>
          <span>{post.view_count} 阅读</span>
        </div>
      </div>
    </Link>
  )
}
