/**
 * Magazine 主题 —— 标签页
 */
import Link from 'next/link'
import type { TagsPageData } from '@/lib/theme-types'
import { Tag as TagIcon, TrendingUp } from 'lucide-react'

export function TagsLayout({ tags }: TagsPageData) {
  return (
    <div className="min-h-screen bg-gray-100 dark:bg-neutral-950">
      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex items-center gap-3 mb-6">
          <TrendingUp className="w-5 h-5 text-red-600" />
          <h1 className="text-3xl font-black text-gray-900 dark:text-gray-100">标签</h1>
          <span className="text-sm text-gray-400 bg-white dark:bg-neutral-900 border border-gray-200 dark:border-neutral-700 px-3 py-1">
            {tags.length} 个
          </span>
        </div>

        <div className="bg-white dark:bg-neutral-900 border border-gray-200 dark:border-neutral-800 p-8">
          {tags.length === 0 ? (
            <p className="text-center text-gray-400 py-8">暂无标签</p>
          ) : (
            <div className="flex flex-wrap gap-3">
              {tags.map((tag) => {
                const size = tag.post_count ?? 1
                const fontSize = Math.min(1.2, 0.75 + size * 0.05)
                return (
                  <Link
                    key={tag.id}
                    href={`/tags?tag=${tag.slug}`}
                    className="group inline-flex items-center gap-1.5 px-4 py-2
                               bg-gray-100 dark:bg-neutral-800 border border-gray-200 dark:border-neutral-700
                               hover:bg-red-600 hover:border-red-600
                               hover:text-white transition-all duration-200"
                    style={{ fontSize: `${fontSize}rem` }}
                  >
                    <TagIcon className="w-3 h-3" />
                    <span className="font-semibold text-gray-700 dark:text-gray-300
                                     group-hover:text-white transition-colors">
                      {tag.name}
                    </span>
                    {tag.post_count != null && (
                      <span className="text-gray-400 dark:text-gray-500 group-hover:text-red-100 text-xs">
                        {tag.post_count}
                      </span>
                    )}
                  </Link>
                )
              })}
            </div>
          )}
        </div>
      </main>
    </div>
  )
}
