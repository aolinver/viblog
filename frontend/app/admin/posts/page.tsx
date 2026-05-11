/**
 * 后台文章列表管理页
 */
'use client'

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { postAPI, PostStatus } from '@/lib/api'
import Link from 'next/link'
import {
  Plus, Search, Filter, Eye, Edit, Trash2,
  CheckCircle, XCircle, Loader2
} from 'lucide-react'
import toast from 'react-hot-toast'
import { formatDate } from '@/lib/utils'

export default function PostsManagePage() {
  const queryClient = useQueryClient()
  const [page, setPage] = useState(1)
  const [status, setStatus] = useState<PostStatus | ''>('')
  const [keyword, setKeyword] = useState('')
  const [searchInput, setSearchInput] = useState('')

  const { data, isLoading } = useQuery({
    queryKey: ['admin', 'posts', { page, status, keyword }],
    queryFn: () => postAPI.adminList({
      page,
      page_size: 10,
      status: status || undefined,
      keyword: keyword || undefined,
    }),
  })

  const posts = data?.data?.list || []
  const meta = data?.data?.meta
  const totalPages = meta?.total_pages || 1

  const deleteMutation = useMutation({
    mutationFn: postAPI.delete,
    onSuccess: () => { toast.success('文章已删除'); queryClient.invalidateQueries({ queryKey: ['admin', 'posts'] }) },
    onError: () => toast.error('删除失败'),
  })

  const publishMutation = useMutation({
    mutationFn: postAPI.publish,
    onSuccess: () => { toast.success('文章已发布'); queryClient.invalidateQueries({ queryKey: ['admin', 'posts'] }) },
    onError: () => toast.error('发布失败'),
  })

  const unpublishMutation = useMutation({
    mutationFn: postAPI.unpublish,
    onSuccess: () => { toast.success('文章已下架'); queryClient.invalidateQueries({ queryKey: ['admin', 'posts'] }) },
    onError: () => toast.error('下架失败'),
  })

  const handleSearch = () => { setKeyword(searchInput); setPage(1) }

  const handleDelete = (id: number, title: string) => {
    if (confirm(`确认删除文章《${title}》吗？此操作不可撤销。`)) deleteMutation.mutate(id)
  }

  return (
    <div className="space-y-5">
      {/* 页面标题 */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">文章管理</h1>
          <p className="text-sm text-gray-400 dark:text-gray-500">共 {meta?.total || 0} 篇文章</p>
        </div>
        <Link
          href="/admin/posts/new"
          className="flex items-center gap-2 px-4 py-2.5
                     bg-blue-600 dark:bg-blue-500 text-white dark:text-white
                     text-sm font-semibold rounded-xl
                     hover:bg-blue-700 dark:hover:bg-blue-600 transition-colors shadow-sm"
        >
          <Plus className="w-4 h-4" />
          写新文章
        </Link>
      </div>

      {/* 筛选栏 */}
      <div className="bg-white dark:bg-neutral-800 rounded-2xl p-4 shadow-sm border border-gray-200 dark:border-neutral-700">
        <div className="flex flex-wrap gap-3">
          <div className="flex flex-1 min-w-48 gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 dark:text-gray-500" />
              <input
                type="text"
                placeholder="搜索文章标题..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                className="w-full pl-9 pr-4 py-2 text-sm
                           border border-gray-200 dark:border-neutral-600 rounded-xl
                           bg-white dark:bg-neutral-700 text-gray-800 dark:text-gray-100
                           placeholder-gray-400 dark:placeholder-gray-500
                           focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400"
              />
            </div>
            <button
              onClick={handleSearch}
              className="px-4 py-2 bg-gray-100 dark:bg-neutral-700 text-gray-600 dark:text-gray-300
                         text-sm rounded-xl hover:bg-gray-200 dark:hover:bg-neutral-600 transition-colors"
            >
              搜索
            </button>
          </div>

          <div className="flex items-center gap-1">
            <Filter className="w-4 h-4 text-gray-400 dark:text-gray-500" />
            {(['', 'published', 'draft', 'offline'] as const).map((s) => (
              <button
                key={s}
                onClick={() => { setStatus(s); setPage(1) }}
                className={`px-3 py-2 text-xs font-medium rounded-lg transition-colors
                           ${status === s
                    ? 'bg-blue-600 dark:bg-blue-500 text-white dark:text-white'
                    : 'bg-gray-50 dark:bg-neutral-700 text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-neutral-600'
                  }`}
              >
                {s === '' ? '全部' : s === 'published' ? '已发布' : s === 'draft' ? '草稿' : '已下架'}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 文章列表 */}
      <div className="bg-white dark:bg-neutral-800 rounded-2xl shadow-sm border border-gray-200 dark:border-neutral-700 overflow-hidden">
        {isLoading ? (
          <div className="flex items-center justify-center py-16 text-gray-400 dark:text-gray-500">
            <Loader2 className="w-6 h-6 animate-spin mr-2" />
            加载中...
          </div>
        ) : posts.length === 0 ? (
          <div className="text-center py-16 text-gray-400 dark:text-gray-500">
            <p className="text-lg mb-2">没有找到文章</p>
            <Link href="/admin/posts/new" className="text-gray-600 dark:text-gray-400 hover:underline text-sm">
              写第一篇文章 →
            </Link>
          </div>
        ) : (
          <table className="w-full">
            <thead className="bg-gray-50 dark:bg-neutral-700 border-b border-gray-200 dark:border-neutral-700">
              <tr>
                <th className="text-left text-xs font-semibold uppercase text-gray-400 dark:text-gray-500 px-6 py-3">文章标题</th>
                <th className="text-left text-xs font-semibold uppercase text-gray-400 dark:text-gray-500 px-4 py-3 hidden md:table-cell">状态</th>
                <th className="text-left text-xs font-semibold uppercase text-gray-400 dark:text-gray-500 px-4 py-3 hidden lg:table-cell">阅读量</th>
                <th className="text-left text-xs font-semibold uppercase text-gray-400 dark:text-gray-500 px-4 py-3 hidden xl:table-cell">创建时间</th>
                <th className="text-right text-xs font-semibold uppercase text-gray-400 dark:text-gray-500 px-6 py-3">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-neutral-700">
              {posts.map((post) => (
                <tr key={post.id} className="hover:bg-gray-50 dark:hover:bg-neutral-700 transition-colors">
                  <td className="px-6 py-4">
                    <div>
                      <Link
                        href={`/admin/posts/${post.id}`}
                        className="font-medium text-gray-800 dark:text-gray-100 hover:text-blue-600 dark:hover:text-blue-400 line-clamp-1 block"
                      >
                        {post.title}
                      </Link>
                      {post.tags && post.tags.length > 0 && (
                        <div className="flex gap-1 mt-1">
                          {post.tags.slice(0, 3).map((tag) => (
                            <span
                              key={tag.id}
                              className="text-xs px-1.5 py-0.5 rounded-full"
                              style={{ backgroundColor: tag.color + '20', color: tag.color }}
                            >
                              {tag.name}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </td>

                  <td className="px-4 py-4 hidden md:table-cell">
                    <StatusBadge status={post.status} />
                  </td>

                  <td className="px-4 py-4 hidden lg:table-cell text-sm text-gray-400 dark:text-gray-500">
                    <span className="flex items-center gap-1">
                      <Eye className="w-3.5 h-3.5" />
                      {post.view_count}
                    </span>
                  </td>

                  <td className="px-4 py-4 hidden xl:table-cell text-sm text-gray-400 dark:text-gray-500">
                    {formatDate(post.created_at)}
                  </td>

                  <td className="px-6 py-4">
                    <div className="flex items-center justify-end gap-2">
                      {post.status !== 'published' ? (
                        <button
                          onClick={() => publishMutation.mutate(post.id)}
                          disabled={publishMutation.isPending}
                          className="p-1.5 text-green-500 hover:bg-green-50 dark:hover:bg-green-900/30 rounded-lg transition-colors"
                          title="发布"
                        >
                          <CheckCircle className="w-4 h-4" />
                        </button>
                      ) : (
                        <button
                          onClick={() => unpublishMutation.mutate(post.id)}
                          disabled={unpublishMutation.isPending}
                          className="p-1.5 text-yellow-500 hover:bg-yellow-50 dark:hover:bg-yellow-900/30 rounded-lg transition-colors"
                          title="下架"
                        >
                          <XCircle className="w-4 h-4" />
                        </button>
                      )}

                      <Link
                        href={`/admin/posts/${post.id}`}
                        className="p-1.5 text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-neutral-600 rounded-lg transition-colors"
                        title="编辑"
                      >
                        <Edit className="w-4 h-4" />
                      </Link>

                      <button
                        onClick={() => handleDelete(post.id, post.title)}
                        disabled={deleteMutation.isPending}
                        className="p-1.5 text-red-400 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-lg transition-colors"
                        title="删除"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {totalPages > 1 && (
          <div className="flex items-center justify-between px-6 py-4 border-t border-gray-100 dark:border-neutral-700">
            <span className="text-sm text-gray-400 dark:text-gray-500">
              第 {page} / {totalPages} 页
            </span>
            <div className="flex gap-2">
              <button
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page === 1}
                className="px-3 py-1.5 text-sm border border-gray-200 dark:border-neutral-600
                           text-gray-600 dark:text-gray-400 rounded-lg
                           disabled:opacity-40 hover:bg-gray-50 dark:hover:bg-neutral-700 transition-colors"
              >
                上一页
              </button>
              <button
                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="px-3 py-1.5 text-sm border border-gray-200 dark:border-neutral-600
                           text-gray-600 dark:text-gray-400 rounded-lg
                           disabled:opacity-40 hover:bg-gray-50 dark:hover:bg-neutral-700 transition-colors"
              >
                下一页
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { label: string; className: string }> = {
    published: { label: '已发布', className: 'bg-green-50 dark:bg-green-900/30 text-green-600 dark:text-green-400' },
    draft: { label: '草稿', className: 'bg-yellow-50 dark:bg-yellow-900/30 text-yellow-600 dark:text-yellow-400' },
    offline: { label: '已下架', className: 'bg-gray-100 dark:bg-neutral-700 text-gray-500 dark:text-gray-400' },
  }
  const config = map[status] || { label: status, className: 'bg-gray-100 dark:bg-neutral-700 text-gray-500 dark:text-gray-400' }
  return (
    <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${config.className}`}>
      {config.label}
    </span>
  )
}
