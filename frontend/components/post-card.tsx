/**
 * 前台博客卡片组件
 */
import Link from 'next/link'
import Image from 'next/image'
import { Post, Tag } from '@/lib/api'
import { formatDate, truncate } from '@/lib/utils'
import { Eye, Clock, Tag as TagIcon } from 'lucide-react'

interface PostCardProps {
  post: Post
  featured?: boolean  // 精选文章使用大卡片样式
}

export function PostCard({ post, featured = false }: PostCardProps) {
  const excerpt = post.excerpt || truncate(post.content, 120)

  return (
    <article className={`bg-white dark:bg-neutral-800 rounded-2xl shadow-sm border border-gray-100 dark:border-neutral-700 overflow-hidden 
                          hover:shadow-md transition-all duration-300 hover:-translate-y-0.5
                          ${featured ? 'md:flex' : ''}`}>
      {/* 封面图 */}
      {post.cover_image && (
        <div className={`relative overflow-hidden ${featured ? 'md:w-2/5 h-56 md:h-auto' : 'h-48'}`}>
          <Image
            src={post.cover_image}
            alt={post.title}
            fill
            className="object-cover hover:scale-105 transition-transform duration-500"
          />
        </div>
      )}

      {/* 内容 */}
      <div className={`p-6 ${featured ? 'md:flex-1' : ''}`}>
        {/* 标签 */}
        {post.tags && post.tags.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-3">
            {post.tags.slice(0, 3).map((tag) => (
              <TagBadge key={tag.id} tag={tag} />
            ))}
          </div>
        )}

        {/* 标题 */}
        <Link href={`/post/${post.slug}`}>
          <h2 className={`font-bold text-gray-900 dark:text-gray-100 hover:text-blue-600 dark:hover:text-blue-400 transition-colors
                           line-clamp-2 mb-2 ${featured ? 'text-2xl' : 'text-xl'}`}>
            {post.title}
          </h2>
        </Link>

        {/* 摘要 */}
        <p className="text-gray-500 dark:text-gray-400 text-sm line-clamp-2 mb-4">{excerpt}</p>

        {/* 底部信息 */}
        <div className="flex items-center justify-between text-xs text-gray-400 dark:text-gray-500">
          <div className="flex items-center gap-3">
            {/* 作者头像 + 名字 */}
            {post.author && (
              <div className="flex items-center gap-1.5">
                <div className="w-5 h-5 rounded-full bg-gradient-to-r from-blue-500 to-blue-700 
                                 dark:from-blue-600 dark:to-blue-800
                                 flex items-center justify-center text-white text-xs font-bold">
                  {post.author.nickname?.charAt(0).toUpperCase()}
                </div>
                <span className="text-gray-600 dark:text-gray-400">{post.author.nickname || post.author.username}</span>
              </div>
            )}

            {/* 发布日期 */}
            <div className="flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" />
              <span>{formatDate(post.published_at || post.created_at)}</span>
            </div>
          </div>

          {/* 阅读量 */}
          <div className="flex items-center gap-1">
            <Eye className="w-3.5 h-3.5" />
            <span>{post.view_count}</span>
          </div>
        </div>
      </div>
    </article>
  )
}

/** 标签徽章组件 */
export function TagBadge({ tag, onClick }: { tag: Tag; onClick?: () => void }) {
  const content = (
    <span
      className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium 
                   cursor-pointer hover:opacity-80 transition-opacity"
      style={{
        backgroundColor: tag.color + '20',  // 颜色 + 透明度
        color: tag.color,
        border: `1px solid ${tag.color}40`,
      }}
      onClick={onClick}
    >
      <TagIcon className="w-2.5 h-2.5" />
      {tag.name}
    </span>
  )

  if (onClick) return content

  return (
    <Link href={`/tag/${tag.slug}`}>
      {content}
    </Link>
  )
}
