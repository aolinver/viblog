/**
 * 文章详情页 —— 数据获取层
 */
import { notFound } from 'next/navigation'
import { ThemeLoader } from '@/components/theme-loader'
import { Post } from '@/lib/api'
import type { Metadata } from 'next'
import { getServerApiUrl } from '@/lib/server-api-url'

interface PageProps {
  params: Promise<{ slug: string }>
}

async function getPost(slug: string): Promise<Post | null> {
  try {
    const apiUrl = getServerApiUrl()
    const res = await fetch(`${apiUrl}/api/public/posts/slug/${slug}`, {
      next: { revalidate: 300 },
    })
    if (!res.ok) return null
    const data = await res.json()
    return data.code === 0 ? data.data : null
  } catch {
    return null
  }
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params
  const post = await getPost(slug)
  if (!post) return { title: '文章不存在' }
  return {
    title: post.title,
    description: post.excerpt || post.title,
    openGraph: {
      title: post.title,
      description: post.excerpt,
      images: post.cover_image ? [post.cover_image] : [],
    },
  }
}

export default async function PostPage({ params }: PageProps) {
  const { slug } = await params
  const post = await getPost(slug)
  if (!post) notFound()

  return <ThemeLoader layout="PostLayout" post={post} />
}
