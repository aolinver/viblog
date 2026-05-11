/**
 * 前台首页 —— 数据获取层
 * 只负责服务端数据获取，渲染完全委托给 ThemeLoader
 */

import { ThemeLoader } from '@/components/theme-loader'
import { Post, Tag } from '@/lib/api'
import { getServerApiUrl } from '@/lib/server-api-url'

async function getPosts(): Promise<{ posts: Post[]; total: number }> {
  try {
    const apiUrl = getServerApiUrl()
    const res = await fetch(
      `${apiUrl}/api/public/posts?page=1&page_size=12&status=published`,
      { next: { revalidate: 60 } }
    )
    if (!res.ok) throw new Error('获取文章失败')
    const data = await res.json()
    if (data.code === 0) {
      return { posts: data.data.list || [], total: data.data.meta?.total || 0 }
    }
    return { posts: [], total: 0 }
  } catch {
    return { posts: [], total: 0 }
  }
}

async function getTags(): Promise<Tag[]> {
  try {
    const apiUrl = getServerApiUrl()
    const res = await fetch(`${apiUrl}/api/public/tags`, {
      next: { revalidate: 300 },
    })
    if (!res.ok) return []
    const data = await res.json()
    return data.code === 0 ? data.data || [] : []
  } catch {
    return []
  }
}

export default async function HomePage() {
  const [{ posts, total }, tags] = await Promise.all([getPosts(), getTags()])

  return (
    <ThemeLoader
      layout="HomeLayout"
      posts={posts}
      total={total}
      tags={tags}
    />
  )
}
