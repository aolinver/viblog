/**
 * 后台仪表盘
 */
'use client'

import { useQuery } from '@tanstack/react-query'
import { postAPI } from '@/lib/api'
import { FileText, Eye, TrendingUp, Plus } from 'lucide-react'
import Link from 'next/link'
import { useAuthStore } from '@/lib/store'

export default function AdminDashboard() {
  const isAuthenticated = useAuthStore(s => s.isAuthenticated)
  const { data: postsData } = useQuery({
    queryKey: ['admin', 'posts', 'stats'],
    queryFn: () => postAPI.adminList({ page: 1, page_size: 5 }),
    enabled: isAuthenticated,
    retry: 1,
  })

  const total = postsData?.data?.meta?.total || 0
  const recentPosts = postsData?.data?.list || []

  const stats = [
    { label: '文章总数', value: total, icon: FileText, href: '/admin/posts' },
    { label: '已发布', value: recentPosts.filter(p => p.status === 'published').length, icon: TrendingUp, href: '/admin/posts?status=published' },
    { label: '草稿', value: recentPosts.filter(p => p.status === 'draft').length, icon: FileText, href: '/admin/posts?status=draft' },
    { label: '总阅读量', value: recentPosts.reduce((sum, p) => sum + p.view_count, 0), icon: Eye, href: '#' },
  ]

  return (
    <div className="space-y-6">
      {/* 页面标题 */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">仪表盘</h1>
          <p className="text-sm text-gray-500 dark:text-gray-500 mt-0.5">博客系统概览</p>
        </div>
        <Link
          href="/admin/posts/new"
          className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 dark:bg-blue-500 text-white dark:text-white
                     text-sm font-medium rounded-xl hover:bg-blue-700 dark:hover:bg-blue-600 transition-colors shadow-sm"
        >
          <Plus className="w-4 h-4" />
          写新文章
        </Link>
      </div>

      {/* 统计卡片 */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat) => (
          <Link
            key={stat.label}
            href={stat.href}
            className="bg-white dark:bg-neutral-800 rounded-2xl p-5 shadow-sm
                       border border-gray-200 dark:border-neutral-700
                       hover:shadow-md hover:-translate-y-0.5 transition-all"
          >
            <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-900/30
                            flex items-center justify-center mb-3 text-blue-600 dark:text-blue-400">
              <stat.icon className="w-5 h-5" />
            </div>
            <div className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-0.5">{stat.value}</div>
            <div className="text-sm text-gray-500 dark:text-gray-500">{stat.label}</div>
          </Link>
        ))}
      </div>

      {/* 最近文章 */}
      <div className="bg-white dark:bg-neutral-800 rounded-2xl shadow-sm border border-gray-200 dark:border-neutral-700">
        <div className="flex items-center justify-between p-5 border-b border-gray-100 dark:border-neutral-700">
          <h2 className="font-semibold text-gray-800 dark:text-gray-100">最近文章</h2>
          <Link href="/admin/posts" className="text-sm text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200">
            查看全部 →
          </Link>
        </div>
        <div className="divide-y divide-gray-100 dark:divide-neutral-700">
          {recentPosts.length === 0 ? (
            <div className="p-8 text-center text-gray-400 dark:text-gray-500">
              <FileText className="w-10 h-10 mx-auto mb-2 opacity-40" />
              <p>还没有文章，快去写第一篇吧</p>
            </div>
          ) : (
            recentPosts.map((post) => (
              <div key={post.id} className="flex items-center gap-4 p-4 hover:bg-gray-50 dark:hover:bg-neutral-700 transition-colors">
                <div className="flex-1 min-w-0">
                  <Link
                    href={`/admin/posts/${post.id}`}
                    className="font-medium text-gray-800 dark:text-gray-100 hover:text-blue-600 dark:hover:text-blue-400 transition-colors truncate block"
                  >
                    {post.title}
                  </Link>
                  <div className="flex items-center gap-3 mt-0.5 text-xs text-gray-400 dark:text-gray-500">
                    <span className={`px-2 py-0.5 rounded-full font-medium
                                     ${post.status === 'published' ? 'bg-green-50 dark:bg-green-900/30 text-green-600 dark:text-green-400' :
                        post.status === 'draft' ? 'bg-yellow-50 dark:bg-yellow-900/30 text-yellow-600 dark:text-yellow-400' :
                          'bg-gray-100 dark:bg-neutral-700 text-gray-500 dark:text-gray-400'}`}>
                      {post.status === 'published' ? '已发布' :
                        post.status === 'draft' ? '草稿' : '已下架'}
                    </span>
                    <span>{post.view_count} 阅读</span>
                  </div>
                </div>
                <Link
                  href={`/admin/posts/${post.id}`}
                  className="text-sm text-gray-400 dark:text-gray-500 hover:text-blue-600 dark:hover:text-blue-400 shrink-0"
                >
                  编辑
                </Link>
              </div>
            ))
          )}
        </div>
      </div>

      {/* 快捷操作 */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { href: '/admin/posts/new', label: '✏️ 写文章', desc: '创建新文章' },
          { href: '/admin/tags', label: '🏷️ 管理标签', desc: '添加/编辑标签' },
          { href: '/admin/plugins', label: '🧩 插件', desc: '管理插件' },
          { href: '/admin/settings', label: '⚙️ 设置', desc: '系统配置' },
        ].map((action) => (
          <Link
            key={action.href}
            href={action.href}
            className="bg-white dark:bg-neutral-800 rounded-xl p-4
                       border border-gray-200 dark:border-neutral-700 shadow-sm
                       hover:border-gray-300 dark:hover:border-neutral-600
                       hover:shadow-md transition-all text-center"
          >
            <div className="text-2xl mb-1">{action.label.split(' ')[0]}</div>
            <div className="text-sm font-medium text-gray-700 dark:text-gray-200">
              {action.label.split(' ').slice(1).join(' ')}
            </div>
            <div className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">{action.desc}</div>
          </Link>
        ))}
      </div>
    </div>
  )
}
