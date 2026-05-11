'use client'
/**
 * Minimal 主题 —— 标签页
 */
import Link from 'next/link'
import type { TagsPageData } from '@/lib/theme-types'
import { useTheme } from '@/components/theme-provider'

export function TagsLayout({ tags }: TagsPageData) {
  const { getOption } = useTheme()
  const fontStyle = (getOption('fontStyle') as string) || 'serif'
  const fontClass = fontStyle === 'serif' ? 'font-serif' : fontStyle === 'mono' ? 'font-mono' : 'font-sans'

  return (
    <div className={`min-h-screen bg-white dark:bg-black ${fontClass}`}>
      <main className="max-w-3xl mx-auto px-6 py-12">
        <h1 className={`${fontClass} text-3xl font-bold text-gray-900 dark:text-gray-100 mb-10`}>
          标签 <span className="text-base font-normal text-gray-400">({tags.length})</span>
        </h1>

        {tags.length === 0 ? (
          <p className="text-gray-300 dark:text-neutral-700">暂无标签</p>
        ) : (
          <div className="flex flex-wrap gap-3">
            {tags.map((tag) => (
              <Link
                key={tag.id}
                href={`/tags?tag=${tag.slug}`}
                className="group text-sm text-gray-500 dark:text-neutral-500
                           hover:text-gray-900 dark:hover:text-gray-100 transition-colors"
              >
                <span className="text-gray-300 dark:text-neutral-700 mr-0.5">#</span>
                {tag.name}
                {tag.post_count != null && (
                  <span className="ml-1 text-xs text-gray-300 dark:text-neutral-700
                                   group-hover:text-gray-400 transition-colors">
                    {tag.post_count}
                  </span>
                )}
              </Link>
            ))}
          </div>
        )}
      </main>
    </div>
  )
}
