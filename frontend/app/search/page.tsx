/**
 * 搜索页面
 */
import { Navbar } from '@/components/navbar'
import { PostCard } from '@/components/post-card'
import Link from 'next/link'
import { Post } from '@/lib/api'
import { getServerApiUrl } from '@/lib/server-api-url'

interface SearchPageProps {
  searchParams: Promise<{ q?: string }>
}

// 服务端搜索
async function searchPosts(query: string): Promise<Post[]> {
  if (!query || query.trim().length === 0) return []
  
  try {
    const apiUrl = getServerApiUrl()
    const res = await fetch(
      `${apiUrl}/api/public/posts?page=1&page_size=50&status=published&keyword=${encodeURIComponent(query)}`,
      { next: { revalidate: 30 } }
    )
    if (!res.ok) return []
    const data = await res.json()
    if (data.code === 0) {
      return data.data.list || []
    }
    return []
  } catch {
    return []
  }
}

export default async function SearchPage({ searchParams }: SearchPageProps) {
  const params = await searchParams
  const query = params.q || ''
  const posts = await searchPosts(query)

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-neutral-900">
      <Navbar />

      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-2">
            搜索结果
          </h1>
          {query ? (
            <p className="text-gray-500 dark:text-gray-400">
              关键词 "<span className="text-blue-600 dark:text-blue-400">{query}</span>" 
              共找到 {posts.length} 篇相关文章
            </p>
          ) : (
            <p className="text-gray-500 dark:text-gray-400">请输入搜索关键词</p>
          )}
        </div>

        {/* 搜索表单 */}
        <form action="/search" method="get" className="mb-8">
          <div className="flex gap-2">
            <input
              name="q"
              type="text"
              defaultValue={query}
              placeholder="输入关键词搜索文章..."
              className="flex-1 px-4 py-3 bg-white dark:bg-neutral-800 border border-gray-200 dark:border-neutral-700 rounded-xl 
                         text-gray-800 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500
                         focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400"
            />
            <button
              type="submit"
              className="px-6 py-3 bg-blue-600 dark:bg-blue-500 text-white font-medium rounded-xl hover:bg-blue-700 dark:hover:bg-blue-600 transition-colors"
            >
              搜索
            </button>
          </div>
        </form>

        {/* 搜索结果 */}
        {query && posts.length === 0 ? (
          <div className="text-center py-16">
            <div className="text-6xl mb-4">🔍</div>
            <h3 className="text-xl font-semibold text-gray-600 dark:text-gray-300 mb-2">未找到相关文章</h3>
            <p className="text-gray-400 dark:text-gray-500 mb-6">换个关键词试试吧</p>
            <Link
              href="/"
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-600 dark:bg-blue-500 text-white font-medium rounded-xl hover:bg-blue-700 transition-colors"
            >
              返回首页
            </Link>
          </div>
        ) : posts.length > 0 ? (
          <div className="grid gap-6 sm:grid-cols-2">
            {posts.map((post) => (
              <PostCard key={post.id} post={post} />
            ))}
          </div>
        ) : null}
      </main>

      <footer className="mt-16 bg-white dark:bg-neutral-800 border-t border-gray-100 dark:border-neutral-700">
        <div className="max-w-6xl mx-auto px-4 py-6 text-center text-sm text-gray-400 dark:text-gray-500">
          <p>© 2026 Viblog · Powered by Go + Next.js</p>
        </div>
      </footer>
    </div>
  )
}
