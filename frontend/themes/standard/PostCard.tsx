/**
 * Standard 主题 —— 文章卡片组件
 */
import Link from 'next/link'
import type { Post, Tag } from '@/lib/api'
import { formatDate } from '@/lib/utils'
import { Calendar, Eye, Tag as TagIcon } from 'lucide-react'

interface PostCardProps {
  post: Post
  featured?: boolean
}

export function StandardPostCard({ post, featured = false }: PostCardProps) {
  if (featured) {
    return (
      <Link href={`/post/${post.slug}`} className="group block">
        <div className="bg-white dark:bg-neutral-900 rounded-2xl shadow-sm
                        border border-gray-100 dark:border-neutral-800
                        hover:shadow-md transition-all duration-200 overflow-hidden">
          {post.cover_image && (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={post.cover_image}
              alt={post.title}
              className="w-full h-52 object-cover group-hover:scale-[1.01] transition-transform duration-300"
            />
          )}
          <div className="p-6">
            <TagList tags={post.tags ?? []} />
            <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100
                           group-hover:text-blue-600 dark:group-hover:text-blue-400
                           transition-colors mt-2 mb-3 leading-snug">
              {post.title}
            </h2>
            {post.excerpt && (
              <p className="text-gray-500 dark:text-gray-400 text-sm leading-relaxed line-clamp-3 mb-4">
                {post.excerpt}
              </p>
            )}
            <PostMeta post={post} />
          </div>
        </div>
      </Link>
    )
  }

  return (
    <Link href={`/post/${post.slug}`} className="group block h-full">
      <div className="bg-white dark:bg-neutral-900 rounded-2xl shadow-sm
                      border border-gray-100 dark:border-neutral-800
                      hover:shadow-md hover:-translate-y-0.5 transition-all duration-200
                      overflow-hidden flex flex-col h-full">
        {post.cover_image && (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={post.cover_image}
            alt={post.title}
            className="w-full h-40 object-cover group-hover:scale-[1.02] transition-transform duration-300"
          />
        )}
        <div className="p-5 flex flex-col flex-1">
          <TagList tags={post.tags ?? []} />
          <h3 className="text-base font-bold text-gray-900 dark:text-gray-100
                         group-hover:text-blue-600 dark:group-hover:text-blue-400
                         transition-colors mt-2 mb-2 leading-snug line-clamp-2">
            {post.title}
          </h3>
          {post.excerpt && (
            <p className="text-gray-500 dark:text-gray-400 text-sm leading-relaxed line-clamp-2 mb-4 flex-1">
              {post.excerpt}
            </p>
          )}
          <PostMeta post={post} />
        </div>
      </div>
    </Link>
  )
}

function TagList({ tags }: { tags: Tag[] }) {
  if (!tags.length) return null
  return (
    <div className="flex flex-wrap gap-1.5">
      {tags.slice(0, 3).map((tag) => (
        <span
          key={tag.id}
          className="inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full
                     bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400"
        >
          <TagIcon className="w-2.5 h-2.5" />
          {tag.name}
        </span>
      ))}
    </div>
  )
}

function PostMeta({ post }: { post: Post }) {
  return (
    <div className="flex items-center gap-3 text-xs text-gray-400 dark:text-gray-500">
      <span className="flex items-center gap-1">
        <Calendar className="w-3 h-3" />
        {formatDate(post.published_at || post.created_at)}
      </span>
      <span className="flex items-center gap-1">
        <Eye className="w-3 h-3" />
        {post.view_count}
      </span>
    </div>
  )
}
