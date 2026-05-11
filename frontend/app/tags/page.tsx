/**
 * 标签页 —— 数据获取层
 */
import { ThemeLoader } from '@/components/theme-loader'
import { Tag } from '@/lib/api'
import { getServerApiUrl } from '@/lib/server-api-url'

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

export default async function TagsPage() {
  const tags = await getTags()
  return <ThemeLoader layout="TagsLayout" tags={tags} />
}
