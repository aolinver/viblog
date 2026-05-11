/**
 * Standard 主题 —— 标签页布局
 */
import Link from 'next/link'
import type { TagsPageData } from '@/lib/theme-types'
import { Tag as TagIcon } from 'lucide-react'

export function TagsLayout({ tags }: TagsPageData) {
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-neutral-950">
      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">标签</h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1">共 {tags.length} 个标签</p>
        </div>

        <div className="bg-white dark:bg-neutral-900 rounded-2xl p-8 shadow-sm
                        border border-gray-100 dark:border-neutral-800">
          {tags.length === 0 ? (
            <p className="text-center text-gray-400 py-8">暂无标签</p>
          ) : (
            <div className="flex flex-wrap gap-3">
              {tags.map((tag) => (
                <Link
                  key={tag.id}
                  href={`/tags?tag=${tag.slug}`}
                  className="group inline-flex items-center gap-2 px-4 py-2.5 rounded-xl
                             bg-gray-50 dark:bg-neutral-800 border border-gray-200 dark:border-neutral-700
                             hover:bg-blue-50 dark:hover:bg-blue-900/20
                             hover:border-blue-200 dark:hover:border-blue-800
                             transition-all duration-200"
                >
                  <TagIcon className="w-3.5 h-3.5 text-gray-400 dark:text-gray-500
                                      group-hover:text-blue-500 dark:group-hover:text-blue-400 transition-colors" />
                  <span className="font-medium text-gray-700 dark:text-gray-300
                                   group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                    {tag.name}
                  </span>
                  {tag.post_count != null && (
                    <span className="text-xs text-gray-400 dark:text-gray-500
                                     bg-gray-200 dark:bg-neutral-700 rounded-full px-1.5 py-0.5">
                      {tag.post_count}
                    </span>
                  )}
                </Link>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  )
}
