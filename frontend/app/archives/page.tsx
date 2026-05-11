/**
 * 归档页 —— 数据获取层
 */
import { ThemeLoader } from '@/components/theme-loader'
import { Post, Tag } from '@/lib/api'
import { getServerApiUrl } from '@/lib/server-api-url'

interface SearchParams {
  page?: string
}

async function getPosts(page: number): Promise<{ posts: Post[]; total: number; totalPages: number }> {
  try {
    const apiUrl = getServerApiUrl()
    const pageSize = 18
    const res = await fetch(
      `${apiUrl}/api/public/posts?page=${page}&page_size=${pageSize}&status=published`,
      { next: { revalidate: 60 } }
    )
    if (!res.ok) throw new Error('获取文章失败')
    const data = await res.json()
    if (data.code === 0) {
      const total = data.data.meta?.total || 0
      return {
        posts: data.data.list || [],
        total,
        totalPages: Math.ceil(total / pageSize),
      }
    }
    return { posts: [], total: 0, totalPages: 1 }
  } catch {
    return { posts: [], total: 0, totalPages: 1 }
  }
}

async function getTags(): Promise<Tag[]> {
  try {
    const apiUrl = getServerApiUrl()
    const res = await fetch(`${apiUrl}/api/public/tags`, { next: { revalidate: 300 } })
    if (!res.ok) return []
    const data = await res.json()
    return data.code === 0 ? data.data || [] : []
  } catch {
    return []
  }
}

export default async function ArchivesPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>
}) {
  const { page: pageStr } = await searchParams
  const currentPage = Math.max(1, parseInt(pageStr ?? '1', 10))
  const [{ posts, total, totalPages }, tags] = await Promise.all([
    getPosts(currentPage),
    getTags(),
  ])

  return (
    <ThemeLoader
      layout="ArchiveLayout"
      posts={posts}
      total={total}
      currentPage={currentPage}
      totalPages={totalPages}
      tags={tags}
    />
  )
}
