/**
 * 前台单页路由 —— /pages/[slug]
 *
 * 渲染「关于」「联系」等自定义页面，完全由当前主题的 PageLayout 负责展示
 */
import { notFound } from 'next/navigation'
import { ThemeLoader } from '@/components/theme-loader'
import type { Metadata } from 'next'
import type { PagePageData } from '@/lib/theme-types'
import { getServerApiUrl } from '@/lib/server-api-url'

interface Props {
  params: Promise<{ slug: string }>
}

async function getPage(slug: string): Promise<PagePageData['page'] | null> {
  try {
    const apiUrl = getServerApiUrl()
    const res = await fetch(`${apiUrl}/api/public/pages/${slug}`, {
      next: { revalidate: 300 },
    })
    if (!res.ok) return null
    const data = await res.json()
    return data.code === 0 ? data.data : null
  } catch {
    return null
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const page = await getPage(slug)
  if (!page) return { title: '页面不存在' }
  return {
    title: page.title,
    description: page.excerpt || page.title,
    openGraph: {
      title: page.title,
      description: page.excerpt,
      images: page.cover_image ? [page.cover_image] : [],
    },
  }
}

export default async function FrontPageRoute({ params }: Props) {
  const { slug } = await params
  const page = await getPage(slug)
  if (!page) notFound()

  return <ThemeLoader layout="PageLayout" page={page} />
}
