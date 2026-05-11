'use client'
/**
 * 后台单页管理页
 *
 * 功能：
 * - 单页列表：显示所有页面（标题/slug/状态/排序/导航）
 * - 新建单页：弹窗编辑器（标题/slug/内容/封面/状态/模板/排序/是否入导航）
 * - 编辑单页：复用编辑器，预填数据
 * - 删除单页：确认后删除
 */

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import {
  Plus,
  Pencil,
  Trash2,
  Eye,
  Globe,
  FileText,
  Loader2,
  X,
  Save,
  ExternalLink,
  ToggleLeft,
  ToggleRight,
  GripVertical,
  AlertTriangle,
} from 'lucide-react'
import { pageAPI, type Page, type CreatePageRequest } from '@/lib/api'
import { useAuthStore } from '@/lib/store'
import MarkdownEditor from '@/components/markdown-editor'

// ─────────────────────────────────────────────────────────
// 工具函数
// ─────────────────────────────────────────────────────────

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^\w-]/g, '')
    .replace(/--+/g, '-')
    .replace(/^-+|-+$/g, '')
}

// ─────────────────────────────────────────────────────────
// 页面编辑器弹窗
// ─────────────────────────────────────────────────────────

interface EditorProps {
  page?: Page
  onClose: () => void
  onSaved: () => void
}

function PageEditor({ page, onClose, onSaved }: EditorProps) {
  const isEdit = !!page

  const [form, setForm] = useState<CreatePageRequest>({
    title: page?.title ?? '',
    slug: page?.slug ?? '',
    content: page?.content ?? '',
    excerpt: page?.excerpt ?? '',
    cover_image: page?.cover_image ?? '',
    status: page?.status ?? 'draft',
    sort: page?.sort ?? 0,
    show_in_nav: page?.show_in_nav ?? false,
    template: page?.template ?? 'default',
  })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [slugEdited, setSlugEdited] = useState(isEdit)

  // 标题自动生成 slug（仅新建时）
  const handleTitleChange = (val: string) => {
    setForm((prev) => ({
      ...prev,
      title: val,
      slug: slugEdited ? prev.slug : slugify(val),
    }))
  }

  const handleSave = async () => {
    if (!form.title.trim()) { setError('标题不能为空'); return }
    if (!form.slug.trim()) { setError('Slug 不能为空'); return }

    setSaving(true)
    setError('')
    try {
      if (isEdit) {
        await pageAPI.update(page.id, form)
      } else {
        await pageAPI.create(form)
      }
      onSaved()
    } catch (e: unknown) {
      const msg = (e as { response?: { data?: { msg?: string } } })?.response?.data?.msg
      setError(msg ?? '保存失败，请重试')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-end bg-black/40 backdrop-blur-sm">
      <div className="w-full max-w-2xl h-full bg-white dark:bg-neutral-900 shadow-2xl flex flex-col overflow-hidden">
        {/* 顶部栏 */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 dark:border-neutral-800 shrink-0">
          <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
            {isEdit ? '编辑单页' : '新建单页'}
          </h2>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 dark:hover:text-gray-200
                       hover:bg-gray-100 dark:hover:bg-neutral-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 表单区域 */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {error && (
            <div className="flex items-center gap-2 px-4 py-3 rounded-lg bg-red-50 dark:bg-red-900/20
                            text-sm text-red-600 dark:text-red-400 border border-red-100 dark:border-red-800">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              {error}
            </div>
          )}

          {/* 标题 */}
          <div>
            <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1.5">
              页面标题 <span className="text-red-400">*</span>
            </label>
            <input
              type="text"
              value={form.title}
              onChange={(e) => handleTitleChange(e.target.value)}
              placeholder="关于我 / 联系方式 / ..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-gray-50 dark:bg-neutral-800
                         border border-gray-200 dark:border-neutral-700 text-sm
                         text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500
                         focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400
                         dark:focus:border-blue-500 transition-all"
            />
          </div>

          {/* Slug */}
          <div>
            <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1.5">
              URL Slug <span className="text-red-400">*</span>
            </label>
            <div className="flex items-center gap-0">
              <span className="px-3 py-2.5 text-xs text-gray-400 dark:text-gray-500
                               bg-gray-100 dark:bg-neutral-700 border border-r-0 border-gray-200
                               dark:border-neutral-600 rounded-l-xl whitespace-nowrap">
                /pages/
              </span>
              <input
                type="text"
                value={form.slug}
                onChange={(e) => { setSlugEdited(true); setForm((p) => ({ ...p, slug: e.target.value })) }}
                placeholder="about"
                className="flex-1 px-3.5 py-2.5 rounded-r-xl bg-gray-50 dark:bg-neutral-800
                           border border-gray-200 dark:border-neutral-700 text-sm
                           text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500
                           focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400
                           dark:focus:border-blue-500 transition-all"
              />
            </div>
            <p className="mt-1.5 text-xs text-gray-400 dark:text-gray-500">
              访问地址：<code className="bg-gray-100 dark:bg-neutral-800 px-1 rounded">/pages/{form.slug || 'about'}</code>
            </p>
          </div>

          {/* 摘要 */}
          <div>
            <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1.5">
              简短描述
            </label>
            <input
              type="text"
              value={form.excerpt}
              onChange={(e) => setForm((p) => ({ ...p, excerpt: e.target.value }))}
              placeholder="一句话描述这个页面（可选）"
              className="w-full px-3.5 py-2.5 rounded-xl bg-gray-50 dark:bg-neutral-800
                         border border-gray-200 dark:border-neutral-700 text-sm
                         text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500
                         focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400
                         dark:focus:border-blue-500 transition-all"
            />
          </div>

          {/* 内容 — Markdown 编辑器 */}
          <div>
            <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1.5">
              页面内容 <span className="text-gray-300 dark:text-gray-600 font-normal">（支持 Markdown）</span>
            </label>
            <MarkdownEditor
              value={form.content ?? ''}
              onChange={(val) => setForm((p) => ({ ...p, content: val ?? '' }))}
              height={320}
              placeholder="# 关于我\n\n你好！我是一名..."
            />
          </div>

          {/* 封面图 */}
          <div>
            <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1.5">
              封面图 URL
            </label>
            <input
              type="url"
              value={form.cover_image}
              onChange={(e) => setForm((p) => ({ ...p, cover_image: e.target.value }))}
              placeholder="https://example.com/image.jpg"
              className="w-full px-3.5 py-2.5 rounded-xl bg-gray-50 dark:bg-neutral-800
                         border border-gray-200 dark:border-neutral-700 text-sm
                         text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500
                         focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400
                         dark:focus:border-blue-500 transition-all"
            />
          </div>

          {/* 两列选项 */}
          <div className="grid grid-cols-2 gap-4">
            {/* 状态 */}
            <div>
              <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1.5">
                状态
              </label>
              <select
                value={form.status}
                onChange={(e) => setForm((p) => ({ ...p, status: e.target.value as 'draft' | 'published' }))}
                className="w-full px-3 py-2.5 rounded-xl bg-gray-50 dark:bg-neutral-800
                           border border-gray-200 dark:border-neutral-700 text-sm
                           text-gray-900 dark:text-gray-100
                           focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400
                           dark:focus:border-blue-500 transition-all"
              >
                <option value="draft">草稿</option>
                <option value="published">已发布</option>
              </select>
            </div>

            {/* 模板 */}
            <div>
              <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1.5">
                页面模板
              </label>
              <select
                value={form.template}
                onChange={(e) => setForm((p) => ({ ...p, template: e.target.value }))}
                className="w-full px-3 py-2.5 rounded-xl bg-gray-50 dark:bg-neutral-800
                           border border-gray-200 dark:border-neutral-700 text-sm
                           text-gray-900 dark:text-gray-100
                           focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400
                           dark:focus:border-blue-500 transition-all"
              >
                <option value="default">默认</option>
                <option value="full-width">全宽</option>
                <option value="contact">联系页</option>
              </select>
            </div>

            {/* 排序权重 */}
            <div>
              <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1.5">
                排序权重
                <span className="ml-1 text-gray-300 dark:text-gray-600 font-normal">（越小越靠前）</span>
              </label>
              <input
                type="number"
                value={form.sort}
                onChange={(e) => setForm((p) => ({ ...p, sort: Number(e.target.value) }))}
                min={0}
                step={10}
                className="w-full px-3.5 py-2.5 rounded-xl bg-gray-50 dark:bg-neutral-800
                           border border-gray-200 dark:border-neutral-700 text-sm
                           text-gray-900 dark:text-gray-100
                           focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400
                           dark:focus:border-blue-500 transition-all"
              />
            </div>

            {/* 是否显示在导航 */}
            <div>
              <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1.5">
                显示在导航栏
              </label>
              <button
                type="button"
                onClick={() => setForm((p) => ({ ...p, show_in_nav: !p.show_in_nav }))}
                className={`flex items-center gap-2.5 px-4 py-2.5 rounded-xl border text-sm font-medium
                            transition-all w-full ${
                  form.show_in_nav
                    ? 'bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800 text-blue-600 dark:text-blue-400'
                    : 'bg-gray-50 dark:bg-neutral-800 border-gray-200 dark:border-neutral-700 text-gray-500 dark:text-gray-400'
                }`}
              >
                {form.show_in_nav
                  ? <ToggleRight className="w-4 h-4" />
                  : <ToggleLeft className="w-4 h-4" />
                }
                {form.show_in_nav ? '显示' : '隐藏'}
              </button>
            </div>
          </div>
        </div>

        {/* 底部操作栏 */}
        <div className="px-6 py-4 border-t border-gray-100 dark:border-neutral-800 flex items-center justify-between shrink-0">
          {isEdit && (
            <a
              href={`/pages/${page.slug}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 text-xs text-gray-400 dark:text-gray-500
                         hover:text-blue-500 dark:hover:text-blue-400 transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              前台预览
            </a>
          )}
          {!isEdit && <span />}

          <div className="flex items-center gap-3">
            <button
              onClick={onClose}
              className="px-4 py-2 text-sm text-gray-500 dark:text-gray-400
                         hover:text-gray-700 dark:hover:text-gray-200 transition-colors"
            >
              取消
            </button>
            <button
              onClick={handleSave}
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-xl text-sm font-medium
                         bg-blue-600 hover:bg-blue-700 text-white transition-colors
                         disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              {saving ? '保存中...' : '保存'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────────────────
// 删除确认弹窗
// ─────────────────────────────────────────────────────────

interface DeleteConfirmProps {
  page: Page
  onCancel: () => void
  onConfirm: () => void
  deleting: boolean
}

function DeleteConfirm({ page, onCancel, onConfirm, deleting }: DeleteConfirmProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
      <div className="w-full max-w-sm mx-4 bg-white dark:bg-neutral-900 rounded-2xl shadow-2xl p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-red-50 dark:bg-red-900/20 flex items-center justify-center">
            <AlertTriangle className="w-5 h-5 text-red-500" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">确认删除</h3>
            <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">此操作不可撤销</p>
          </div>
        </div>
        <p className="text-sm text-gray-600 dark:text-gray-300 mb-6">
          确定要删除页面 <strong>&ldquo;{page.title}&rdquo;</strong> 吗？
        </p>
        <div className="flex gap-3">
          <button
            onClick={onCancel}
            className="flex-1 py-2 text-sm text-gray-500 dark:text-gray-400 rounded-xl
                       border border-gray-200 dark:border-neutral-700 hover:bg-gray-50 dark:hover:bg-neutral-800
                       transition-colors"
          >
            取消
          </button>
          <button
            onClick={onConfirm}
            disabled={deleting}
            className="flex-1 py-2 text-sm font-medium text-white bg-red-500 hover:bg-red-600
                       rounded-xl transition-colors disabled:opacity-60 inline-flex items-center justify-center gap-2"
          >
            {deleting ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
            {deleting ? '删除中...' : '确认删除'}
          </button>
        </div>
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────────────────
// 主页面
// ─────────────────────────────────────────────────────────

export default function AdminPagesPage() {
  const router = useRouter()
  const { isAuthenticated, _hasHydrated } = useAuthStore()

  const [pages, setPages] = useState<Page[]>([])
  const [loading, setLoading] = useState(true)
  const [editorPage, setEditorPage] = useState<Page | undefined>(undefined)
  const [showEditor, setShowEditor] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<Page | null>(null)
  const [deleting, setDeleting] = useState(false)

  // 鉴权检查
  useEffect(() => {
    if (_hasHydrated && !isAuthenticated) {
      router.replace('/admin/login')
    }
  }, [isAuthenticated, _hasHydrated, router])

  const loadPages = useCallback(async () => {
    setLoading(true)
    try {
      const res = await pageAPI.adminList()
      if (res.code === 0) {
        setPages(res.data || [])
      }
    } catch {
      // ignore
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (isAuthenticated) {
      loadPages()
    }
  }, [isAuthenticated, loadPages])

  const openNewEditor = () => {
    setEditorPage(undefined)
    setShowEditor(true)
  }

  const openEditEditor = (page: Page) => {
    setEditorPage(page)
    setShowEditor(true)
  }

  const handleSaved = () => {
    setShowEditor(false)
    loadPages()
  }

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await pageAPI.delete(deleteTarget.id)
      setDeleteTarget(null)
      loadPages()
    } catch {
      // ignore
    } finally {
      setDeleting(false)
    }
  }

  if (!_hasHydrated || !isAuthenticated) return null

  const publishedPages = pages.filter((p) => p.status === 'published')
  const navPages = pages.filter((p) => p.show_in_nav)

  return (
    <div>
      {/* 顶部统计 + 新建按钮 */}
      <div className="flex items-start justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-gray-900 dark:text-gray-100 mb-1">单页管理</h1>
          <p className="text-sm text-gray-400 dark:text-gray-500">
            管理「关于」「联系」等自定义静态页面，页面样式随当前主题自动切换
          </p>
        </div>
        <button
          onClick={openNewEditor}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium
                     bg-blue-600 hover:bg-blue-700 text-white transition-colors shrink-0"
        >
          <Plus className="w-4 h-4" />
          新建单页
        </button>
      </div>

      {/* 统计卡片 */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        {[
          { label: '全部页面', value: pages.length, icon: FileText, color: 'blue' },
          { label: '已发布', value: publishedPages.length, icon: Globe, color: 'green' },
          { label: '显示在导航', value: navPages.length, icon: Eye, color: 'purple' },
        ].map(({ label, value, icon: Icon, color }) => (
          <div
            key={label}
            className="bg-white dark:bg-neutral-900 rounded-2xl border border-gray-100 dark:border-neutral-800
                       p-4 flex items-center gap-3"
          >
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0
                             ${color === 'blue' ? 'bg-blue-50 dark:bg-blue-900/20' :
                               color === 'green' ? 'bg-green-50 dark:bg-green-900/20' :
                               'bg-purple-50 dark:bg-purple-900/20'}`}>
              <Icon className={`w-4.5 h-4.5
                                ${color === 'blue' ? 'text-blue-500' :
                                  color === 'green' ? 'text-green-500' :
                                  'text-purple-500'}`} />
            </div>
            <div>
              <p className="text-xl font-bold text-gray-900 dark:text-gray-100">{value}</p>
              <p className="text-xs text-gray-400 dark:text-gray-500">{label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* 页面列表 */}
      <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-gray-100 dark:border-neutral-800 overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="w-6 h-6 animate-spin text-gray-300 dark:text-gray-600" />
          </div>
        ) : pages.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="w-14 h-14 rounded-2xl bg-gray-50 dark:bg-neutral-800 flex items-center justify-center mb-4">
              <FileText className="w-6 h-6 text-gray-300 dark:text-gray-600" />
            </div>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">还没有任何单页</p>
            <p className="text-xs text-gray-400 dark:text-gray-500 mb-4">创建「关于我」「联系方式」等页面</p>
            <button
              onClick={openNewEditor}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-medium
                         bg-blue-600 hover:bg-blue-700 text-white transition-colors"
            >
              <Plus className="w-4 h-4" />
              新建单页
            </button>
          </div>
        ) : (
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-50 dark:border-neutral-800">
                <th className="text-left text-xs font-medium text-gray-400 dark:text-gray-500 px-5 py-3.5 w-8">
                  <GripVertical className="w-3.5 h-3.5" />
                </th>
                <th className="text-left text-xs font-medium text-gray-400 dark:text-gray-500 px-5 py-3.5">标题</th>
                <th className="text-left text-xs font-medium text-gray-400 dark:text-gray-500 px-5 py-3.5">URL</th>
                <th className="text-left text-xs font-medium text-gray-400 dark:text-gray-500 px-5 py-3.5">模板</th>
                <th className="text-left text-xs font-medium text-gray-400 dark:text-gray-500 px-5 py-3.5">状态</th>
                <th className="text-left text-xs font-medium text-gray-400 dark:text-gray-500 px-5 py-3.5">导航</th>
                <th className="text-right text-xs font-medium text-gray-400 dark:text-gray-500 px-5 py-3.5">操作</th>
              </tr>
            </thead>
            <tbody>
              {pages.map((pg, idx) => (
                <tr
                  key={pg.id}
                  className={`border-b border-gray-50 dark:border-neutral-800/60 last:border-0
                               hover:bg-gray-50/50 dark:hover:bg-neutral-800/30 transition-colors`}
                >
                  <td className="px-5 py-3.5 text-gray-300 dark:text-gray-600">
                    <GripVertical className="w-4 h-4" />
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-lg bg-blue-50 dark:bg-blue-900/20 flex items-center justify-center shrink-0">
                        <FileText className="w-3.5 h-3.5 text-blue-500 dark:text-blue-400" />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-gray-900 dark:text-gray-100">{pg.title}</p>
                        <p className="text-xs text-gray-400 dark:text-gray-500">
                          排序 {pg.sort}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-3.5">
                    <Link
                      href={`/pages/${pg.slug}`}
                      target="_blank"
                      className="inline-flex items-center gap-1 text-xs text-blue-500 dark:text-blue-400 hover:underline"
                    >
                      /pages/{pg.slug}
                      <ExternalLink className="w-3 h-3" />
                    </Link>
                  </td>
                  <td className="px-5 py-3.5">
                    <span className="text-xs px-2 py-0.5 rounded-md bg-gray-100 dark:bg-neutral-800
                                     text-gray-500 dark:text-gray-400">
                      {pg.template}
                    </span>
                  </td>
                  <td className="px-5 py-3.5">
                    <span className={`inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full
                                      ${pg.status === 'published'
                        ? 'bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400'
                        : 'bg-gray-100 dark:bg-neutral-800 text-gray-500 dark:text-gray-400'}`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${pg.status === 'published' ? 'bg-green-500' : 'bg-gray-400'}`} />
                      {pg.status === 'published' ? '已发布' : '草稿'}
                    </span>
                  </td>
                  <td className="px-5 py-3.5">
                    {pg.show_in_nav ? (
                      <span className="text-xs text-blue-500 dark:text-blue-400 font-medium">显示</span>
                    ) : (
                      <span className="text-xs text-gray-300 dark:text-gray-600">—</span>
                    )}
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="flex items-center justify-end gap-1">
                      <Link
                        href={`/pages/${pg.slug}`}
                        target="_blank"
                        className="p-1.5 rounded-lg text-gray-400 dark:text-gray-500
                                   hover:text-blue-500 dark:hover:text-blue-400
                                   hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors"
                        title="前台预览"
                      >
                        <Eye className="w-4 h-4" />
                      </Link>
                      <button
                        onClick={() => openEditEditor(pg)}
                        className="p-1.5 rounded-lg text-gray-400 dark:text-gray-500
                                   hover:text-blue-500 dark:hover:text-blue-400
                                   hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors"
                        title="编辑"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => setDeleteTarget(pg)}
                        className="p-1.5 rounded-lg text-gray-400 dark:text-gray-500
                                   hover:text-red-500 dark:hover:text-red-400
                                   hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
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
      </div>

      {/* 提示信息 */}
      {pages.length > 0 && (
        <p className="mt-3 text-xs text-gray-400 dark:text-gray-500 text-center">
          单页的样式由当前激活的主题自动控制，切换主题后页面外观会随之变化
        </p>
      )}

      {/* 编辑器弹窗 */}
      {showEditor && (
        <PageEditor
          page={editorPage}
          onClose={() => setShowEditor(false)}
          onSaved={handleSaved}
        />
      )}

      {/* 删除确认弹窗 */}
      {deleteTarget && (
        <DeleteConfirm
          page={deleteTarget}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={handleDeleteConfirm}
          deleting={deleting}
        />
      )}
    </div>
  )
}
