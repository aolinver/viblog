/**
 * 文章编辑器页面（新建/编辑）
 *
 * 学习要点：
 * - 使用 Tiptap 富文本编辑器（基于 ProseMirror）
 * - React Hook Form 管理表单状态
 * - useMutation 处理 POST/PUT 请求
 */
'use client'

import { useState, useCallback, use, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { useEditor, EditorContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Image from '@tiptap/extension-image'
import Link from '@tiptap/extension-link'
import { postAPI, tagAPI, CreatePostRequest, UpdatePostRequest, Tag } from '@/lib/api'
import toast from 'react-hot-toast'
import {
  Save, Send, Eye, ArrowLeft, Bold, Italic, List,
  ListOrdered, Quote, Code, Link2, ImageIcon, Minus,
  Undo, Redo, Loader2, X, Plus, Maximize2, Minimize2,
  FileCode
} from 'lucide-react'
import MarkdownEditor from '@/components/markdown-editor'

interface PageProps {
  params: Promise<{ id: string }>
}

export default function PostEditorPage({ params }: PageProps) {
  const resolvedParams = use(params)
  const isNew = resolvedParams.id === 'new'
  const postId = isNew ? null : parseInt(resolvedParams.id)

  const router = useRouter()
  const queryClient = useQueryClient()
  const [selectedTagIds, setSelectedTagIds] = useState<number[]>([])
  const [isFeatured, setIsFeatured] = useState(false)
  const [slugValue, setSlugValue] = useState('')
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [editorMode, setEditorMode] = useState<'wysiwyg' | 'markdown'>('wysiwyg')
  const [markdownContent, setMarkdownContent] = useState('')
  const [showAddTag, setShowAddTag] = useState(false)
  const [newTagName, setNewTagName] = useState('')
  const [newTagColor, setNewTagColor] = useState('#3b82f6')

  // 全屏时禁止 body 滚动
  useEffect(() => {
    if (isFullscreen) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = ''
    }
    return () => { document.body.style.overflow = '' }
  }, [isFullscreen])

  // ESC 退出全屏
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isFullscreen) setIsFullscreen(false)
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isFullscreen])

  // 获取现有文章（编辑模式）
  const { data: existingPost, isLoading: isLoadingPost } = useQuery({
    queryKey: ['post', postId],
    queryFn: () => postId ? postAPI.getById(postId) : null,
    enabled: !isNew && !!postId,
  })

  // 获取所有标签
  const { data: tagsData } = useQuery({
    queryKey: ['tags'],
    queryFn: tagAPI.list,
  })
  const allTags = tagsData?.data || []

  // Tiptap 富文本编辑器
  const editor = useEditor({
    immediatelyRender: false, // 避免 SSR hydration mismatch
    extensions: [
      StarterKit,
      Image.configure({ inline: false }),
      Link.configure({ openOnClick: false }),
    ],
    content: existingPost?.data?.content || '',
    editorProps: {
      attributes: {
        class: 'prose prose-gray dark:prose-invert max-w-none focus:outline-none min-h-[400px] p-6',
      },
    },
  })

  // 当编辑模式下文章加载完成，填充表单
  const post = existingPost?.data
  const { register, handleSubmit, setValue, watch, formState: { errors, isDirty } } = useForm<{
    title: string
    excerpt: string
    cover_image: string
    slug: string
  }>({
    defaultValues: {
      title: post?.title || '',
      excerpt: post?.excerpt || '',
      cover_image: post?.cover_image || '',
      slug: post?.slug || '',
    },
  })

  // 创建标签
  const createTagMutation = useMutation({
    mutationFn: (data: { name: string; color: string }) => tagAPI.create(data),
    onSuccess: (res) => {
      if (res.code === 0) {
        toast.success('标签创建成功！')
        queryClient.invalidateQueries({ queryKey: ['tags'] })
        // 自动选中新创建的标签
        if (res.data?.id) {
          setSelectedTagIds(prev => [...prev, res.data.id])
        }
        setNewTagName('')
        setShowAddTag(false)
      }
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.msg || '创建标签失败')
    },
  })

  const handleAddTag = () => {
    if (!newTagName.trim()) {
      toast.error('请输入标签名称')
      return
    }
    createTagMutation.mutate({
      name: newTagName.trim(),
      color: newTagColor,
    })
  }

  // 创建文章
  const createMutation = useMutation({
    mutationFn: (data: CreatePostRequest) => postAPI.create(data),
    onSuccess: (res) => {
      if (res.code === 0) {
        toast.success('文章创建成功！')
        queryClient.invalidateQueries({ queryKey: ['admin', 'posts'] })
        router.push(`/admin/posts/${res.data.id}`)
      }
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.msg || '创建失败')
    },
  })

  // 更新文章
  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: UpdatePostRequest }) =>
      postAPI.update(id, data),
    onSuccess: () => {
      toast.success('文章保存成功！')
      queryClient.invalidateQueries({ queryKey: ['post', postId] })
      queryClient.invalidateQueries({ queryKey: ['admin', 'posts'] })
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.msg || '保存失败')
    },
  })

  // 发布文章
  const publishMutation = useMutation({
    mutationFn: () => postAPI.publish(postId!),
    onSuccess: () => {
      toast.success('文章已发布！')
      queryClient.invalidateQueries({ queryKey: ['admin', 'posts'] })
    },
  })

  const onSave = handleSubmit(async (formData) => {
    // 根据当前编辑器模式选择内容
    const content = editorMode === 'markdown'
      ? markdownContent
      : editor?.getHTML() || ''
    const requestData = {
      title: formData.title,
      excerpt: formData.excerpt,
      content,
      cover_image: formData.cover_image,
      slug: formData.slug || undefined,
      tag_ids: selectedTagIds,
      is_featured: isFeatured,
      status: 'draft' as const,
    }

    if (isNew) {
      createMutation.mutate(requestData)
    } else if (postId) {
      updateMutation.mutate({ id: postId, data: requestData })
    }
  })

  const isPending = createMutation.isPending || updateMutation.isPending

  if (!isNew && isLoadingPost) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-6 h-6 animate-spin text-blue-500" />
      </div>
    )
  }

  // ===== 顶部操作栏（共用） =====
  const TopBar = () => (
    <div className="flex items-center gap-3 flex-wrap">
      {!isFullscreen && (
        <>
          <button
            onClick={() => router.push('/admin/posts')}
            className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
          >
            <ArrowLeft className="w-4 h-4" />
            返回
          </button>
          <span className="text-gray-300 dark:text-gray-600">|</span>
          <h1 className="font-semibold text-gray-800 dark:text-gray-100">
            {isNew ? '写新文章' : '编辑文章'}
          </h1>
        </>
      )}

      {isFullscreen && (
        <h1 className="font-semibold text-gray-800 dark:text-gray-100">
          {isNew ? '写新文章' : '编辑文章'}
        </h1>
      )}

      <div className="flex-1" />

      {/* 编辑器模式切换 */}
      <button
        onClick={() => {
          // 切换前同步内容：WYSIWYG → MD 时提取文本，MD → WYSIWYG 时不做转换（保存时决定格式）
          if (editorMode === 'wysiwyg') {
            const html = editor?.getHTML() || ''
            setMarkdownContent(html)
          }
          setEditorMode((prev) => prev === 'wysiwyg' ? 'markdown' : 'wysiwyg')
        }}
        className={`flex items-center gap-2 px-3 py-2 text-sm rounded-xl transition-colors ${
          editorMode === 'markdown'
            ? 'bg-blue-50 dark:bg-blue-600/20 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-800'
            : 'text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-neutral-700'
        }`}
        title={editorMode === 'wysiwyg' ? '切换为 Markdown 模式' : '切换为富文本模式'}
      >
        <FileCode className="w-4 h-4" />
        <span className="hidden sm:inline">{editorMode === 'markdown' ? 'Markdown' : 'Markdown'}</span>
      </button>

      {/* 全屏切换 */}
      <button
        onClick={() => setIsFullscreen(!isFullscreen)}
        className="flex items-center gap-2 px-3 py-2 text-gray-500 hover:text-gray-700
                   dark:text-gray-400 dark:hover:text-gray-200
                   text-sm rounded-xl hover:bg-gray-100 dark:hover:bg-neutral-700 transition-colors"
        title={isFullscreen ? '退出全屏 (Esc)' : '全屏编辑'}
      >
        {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
        <span className="hidden sm:inline">{isFullscreen ? '退出全屏' : '全屏'}</span>
      </button>

      {/* 保存 */}
      <button
        onClick={onSave}
        disabled={isPending}
        className="flex items-center gap-2 px-4 py-2 bg-gray-100 dark:bg-neutral-700 text-gray-700 dark:text-gray-200
                   text-sm font-medium rounded-xl hover:bg-gray-200 dark:hover:bg-neutral-600 transition-colors disabled:opacity-60"
      >
        {isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
        保存草稿
      </button>

      {/* 发布 */}
      {!isNew && postId && (
        <button
          onClick={() => publishMutation.mutate()}
          disabled={publishMutation.isPending}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 dark:bg-blue-500 text-white dark:text-white
                     text-sm font-semibold rounded-xl hover:bg-blue-700 dark:hover:bg-blue-600 transition-colors disabled:opacity-60"
        >
          {publishMutation.isPending ?
            <Loader2 className="w-4 h-4 animate-spin" /> :
            <Send className="w-4 h-4" />
          }
          发布
        </button>
      )}

      {/* 预览 */}
      {post?.slug && (
        <a
          href={`/post/${post.slug}`}
          target="_blank"
          rel="noopener"
          className="flex items-center gap-2 px-4 py-2 border border-gray-200 dark:border-neutral-600
                     text-gray-600 dark:text-gray-300 text-sm rounded-xl
                     hover:bg-gray-50 dark:hover:bg-neutral-700 transition-colors"
        >
          <Eye className="w-4 h-4" />
          预览
        </a>
      )}
    </div>
  )

  // ===== 编辑器主体 =====
  const EditorArea = () => (
    <div className="space-y-4">
      {/* 标题 */}
      <div className="bg-white dark:bg-neutral-800 rounded-2xl shadow-sm border border-gray-200 dark:border-neutral-700 p-5">
        <input
          {...register('title', { required: '请输入文章标题' })}
          defaultValue={post?.title}
          placeholder="输入文章标题..."
          className="w-full text-2xl font-bold text-gray-900 dark:text-gray-100
                     placeholder-gray-300 dark:placeholder-gray-500
                     bg-transparent focus:outline-none border-b border-transparent
                     focus:border-gray-200 dark:focus:border-neutral-600 pb-2"
        />
        {errors.title && (
          <p className="text-red-500 text-xs mt-1">{errors.title.message}</p>
        )}
      </div>

      {/* 编辑器：WYSIWYG 或 Markdown */}
      {editorMode === 'wysiwyg' ? (
        <div className={`bg-white dark:bg-neutral-800 rounded-2xl shadow-sm border border-gray-200 dark:border-neutral-700 overflow-hidden
                        ${isFullscreen ? 'flex flex-col flex-1' : ''}`}>
          {/* 工具栏 */}
          <div className="flex flex-wrap gap-0.5 p-2 border-b border-gray-200 dark:border-neutral-700 bg-gray-50 dark:bg-neutral-700">
            <ToolbarButton onClick={() => editor?.chain().focus().toggleBold().run()} active={editor?.isActive('bold')} title="粗体">
              <Bold className="w-4 h-4" />
            </ToolbarButton>
            <ToolbarButton onClick={() => editor?.chain().focus().toggleItalic().run()} active={editor?.isActive('italic')} title="斜体">
              <Italic className="w-4 h-4" />
            </ToolbarButton>
            <div className="w-px h-6 bg-gray-200 dark:bg-neutral-600 mx-1 self-center" />
            {[1, 2, 3].map((level) => (
              <ToolbarButton
                key={level}
                onClick={() => editor?.chain().focus().toggleHeading({ level: level as 1 | 2 | 3 }).run()}
                active={editor?.isActive('heading', { level })}
                title={`H${level}`}
              >
                <span className="text-xs font-bold">H{level}</span>
              </ToolbarButton>
            ))}
            <div className="w-px h-6 bg-gray-200 dark:bg-neutral-600 mx-1 self-center" />
            <ToolbarButton onClick={() => editor?.chain().focus().toggleBulletList().run()} active={editor?.isActive('bulletList')} title="无序列表">
              <List className="w-4 h-4" />
            </ToolbarButton>
            <ToolbarButton onClick={() => editor?.chain().focus().toggleOrderedList().run()} active={editor?.isActive('orderedList')} title="有序列表">
              <ListOrdered className="w-4 h-4" />
            </ToolbarButton>
            <ToolbarButton onClick={() => editor?.chain().focus().toggleBlockquote().run()} active={editor?.isActive('blockquote')} title="引用">
              <Quote className="w-4 h-4" />
            </ToolbarButton>
            <ToolbarButton onClick={() => editor?.chain().focus().toggleCodeBlock().run()} active={editor?.isActive('codeBlock')} title="代码块">
              <Code className="w-4 h-4" />
            </ToolbarButton>
            <div className="w-px h-6 bg-gray-200 dark:bg-neutral-600 mx-1 self-center" />
            <ToolbarButton onClick={() => editor?.chain().focus().undo().run()} title="撤销">
              <Undo className="w-4 h-4" />
            </ToolbarButton>
            <ToolbarButton onClick={() => editor?.chain().focus().redo().run()} title="重做">
              <Redo className="w-4 h-4" />
            </ToolbarButton>
          </div>

          {/* 编辑区 */}
          <EditorContent
            editor={editor}
            className={isFullscreen ? 'flex-1 overflow-auto' : 'min-h-[500px]'}
          />
        </div>
      ) : (
        <div className="bg-white dark:bg-neutral-800 rounded-2xl shadow-sm border border-gray-200 dark:border-neutral-700 overflow-hidden">
              <MarkdownEditor
                value={markdownContent ?? ''}
                onChange={(val) => setMarkdownContent(val ?? '')}
                height={isFullscreen ? '100%' : 520}
            placeholder="# 文章标题

在这里输入 Markdown 内容...

## 小节标题

- 列表项 1
- 列表项 2

> 引用文本

\`\`\`javascript
console.log('Hello, World!')
\`\`\`
"
          />
        </div>
      )}
    </div>
  )

  // ===== 右侧设置面板 =====
  const SettingsPanel = () => (
    <div className="space-y-4">
      {/* 标签选择 */}
      <div className="bg-white dark:bg-neutral-800 rounded-2xl shadow-sm border border-gray-200 dark:border-neutral-700 p-5">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-semibold text-gray-800 dark:text-gray-100">文章标签</h3>
          <button
            onClick={() => setShowAddTag(!showAddTag)}
            className="flex items-center gap-1 text-xs text-blue-500 dark:text-blue-400 hover:text-blue-600 dark:hover:text-blue-300 transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            新增
          </button>
        </div>

        {/* 新增标签表单 */}
        {showAddTag && (
          <div className="mb-3 p-3 bg-gray-50 dark:bg-neutral-700 rounded-xl space-y-2">
            <input
              type="text"
              value={newTagName}
              onChange={(e) => setNewTagName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleAddTag()}
              placeholder="标签名称"
              className="w-full text-sm bg-white dark:bg-neutral-600 border border-gray-200 dark:border-neutral-500
                         text-gray-800 dark:text-gray-100 rounded-lg px-3 py-2
                         focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400"
              autoFocus
            />
            <div className="flex items-center gap-2">
              <span className="text-xs text-gray-400 dark:text-gray-500">颜色</span>
              <input
                type="color"
                value={newTagColor}
                onChange={(e) => setNewTagColor(e.target.value)}
                className="w-7 h-7 rounded border-0 cursor-pointer bg-transparent"
              />
              <div className="flex-1" />
              <button
                onClick={handleAddTag}
                disabled={createTagMutation.isPending}
                className="px-3 py-1.5 text-xs font-medium bg-blue-600 dark:bg-blue-500 text-white rounded-lg hover:bg-blue-700 dark:hover:bg-blue-600 transition-colors disabled:opacity-60"
              >
                {createTagMutation.isPending ? '创建中...' : '创建'}
              </button>
              <button
                onClick={() => { setShowAddTag(false); setNewTagName('') }}
                className="px-3 py-1.5 text-xs text-gray-500 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-neutral-600 rounded-lg transition-colors"
              >
                取消
              </button>
            </div>
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          {allTags.map((tag: Tag) => {
            const selected = selectedTagIds.includes(tag.id) ||
              (!selectedTagIds.length && post?.tags?.some(t => t.id === tag.id))
            return (
              <button
                key={tag.id}
                onClick={() => {
                  setSelectedTagIds(prev =>
                    prev.includes(tag.id)
                      ? prev.filter(id => id !== tag.id)
                      : [...prev, tag.id]
                  )
                }}
                className="px-3 py-1.5 text-xs font-medium rounded-full border transition-all"
                style={{
                  backgroundColor: selected ? tag.color + '20' : 'transparent',
                  borderColor: tag.color + '60',
                  color: selected ? tag.color : '#6b7280',
                }}
              >
                {tag.name}
              </button>
            )
          })}
          {allTags.length === 0 && !showAddTag && (
            <p className="text-sm text-gray-400">
              还没有标签，点击上方"新增"创建
            </p>
          )}
        </div>
      </div>

      {/* 摘要 */}
      <div className="bg-white dark:bg-neutral-800 rounded-2xl shadow-sm border border-gray-200 dark:border-neutral-700 p-5">
        <h3 className="font-semibold text-gray-800 dark:text-gray-100 mb-3">文章摘要</h3>
        <textarea
          {...register('excerpt')}
          defaultValue={post?.excerpt}
          placeholder="输入文章摘要（不填则自动从内容提取）"
          rows={4}
          className="w-full text-sm text-gray-700 dark:text-gray-200
                     placeholder-gray-300 dark:placeholder-gray-500
                     bg-transparent resize-none focus:outline-none
                     border border-gray-200 dark:border-neutral-600 rounded-xl p-3
                     focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400 focus:border-transparent"
        />
      </div>

      {/* Slug（伪静态 URL） */}
      <div className="bg-white dark:bg-neutral-800 rounded-2xl shadow-sm border border-gray-200 dark:border-neutral-700 p-5">
        <h3 className="font-semibold text-gray-800 dark:text-gray-100 mb-1">URL 别名 (Slug)</h3>
        <p className="text-xs text-gray-400 dark:text-gray-500 mb-3">留空则根据标题自动生成</p>
        <input
          {...register('slug')}
          defaultValue={post?.slug}
          placeholder="如：my-first-post"
          className="w-full text-sm bg-transparent border border-gray-200 dark:border-neutral-600
                     text-gray-800 dark:text-gray-100 rounded-xl px-3 py-2.5
                     focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400"
        />
      </div>

      {/* 封面图 */}
      <div className="bg-white dark:bg-neutral-800 rounded-2xl shadow-sm border border-gray-200 dark:border-neutral-700 p-5">
        <h3 className="font-semibold text-gray-800 dark:text-gray-100 mb-3">封面图 URL</h3>
        <input
          {...register('cover_image')}
          defaultValue={post?.cover_image}
          placeholder="输入图片 URL"
          className="w-full text-sm bg-transparent border border-gray-200 dark:border-neutral-600
                     text-gray-800 dark:text-gray-100 rounded-xl px-3 py-2.5
                     focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400"
        />
      </div>

      {/* 精选 */}
      <div className="bg-white dark:bg-neutral-800 rounded-2xl shadow-sm border border-gray-200 dark:border-neutral-700 p-5">
        <label className="flex items-center gap-3 cursor-pointer">
          <div
            onClick={() => setIsFeatured(!isFeatured)}
            className={`relative w-10 h-5.5 rounded-full transition-colors ${isFeatured ? 'bg-blue-600 dark:bg-blue-500' : 'bg-gray-200 dark:bg-neutral-600'}`}
          >
            <div className={`absolute top-0.5 w-4.5 h-4.5 bg-white rounded-full shadow
                             transition-transform ${isFeatured ? 'translate-x-5' : 'translate-x-0.5'}`}
            />
          </div>
          <span className="text-sm font-medium text-gray-700 dark:text-gray-200">设为精选文章</span>
        </label>
        <p className="text-xs text-gray-400 dark:text-gray-500 mt-1.5">精选文章会在首页置顶展示</p>
      </div>
    </div>
  )

  // ===== 全屏模式 =====
  if (isFullscreen) {
    return (
      <div className="fixed inset-0 z-50 bg-gray-100 dark:bg-neutral-900 flex flex-col overflow-hidden">
        {/* 全屏顶栏 */}
        <div className="shrink-0 bg-white dark:bg-neutral-800 border-b border-gray-200 dark:border-neutral-700 px-6 py-3 shadow-sm">
          <TopBar />
        </div>

        {/* 全屏内容区：左侧编辑 + 右侧设置 */}
        <div className="flex flex-1 overflow-hidden">
          {/* 编辑区（占满剩余空间） */}
          <div className="flex-1 flex flex-col overflow-hidden p-6 space-y-4">
            {/* 标题 */}
            <div className="shrink-0 bg-white dark:bg-neutral-800 rounded-2xl shadow-sm border border-gray-200 dark:border-neutral-700 p-5">
              <input
                {...register('title', { required: '请输入文章标题' })}
                defaultValue={post?.title}
                placeholder="输入文章标题..."
                className="w-full text-2xl font-bold text-gray-900 dark:text-gray-100
                           placeholder-gray-300 dark:placeholder-gray-500
                           bg-transparent focus:outline-none border-b border-transparent
                           focus:border-gray-200 dark:focus:border-neutral-600 pb-2"
              />
            </div>

            {/* 编辑器（弹性撑满） */}
            <div className="flex-1 bg-white dark:bg-neutral-800 rounded-2xl shadow-sm border border-gray-200 dark:border-neutral-700 overflow-hidden flex flex-col">
              {editorMode === 'wysiwyg' ? (
                <>
                  {/* 工具栏 */}
                  <div className="shrink-0 flex flex-wrap gap-0.5 p-2 border-b border-gray-200 dark:border-neutral-700 bg-gray-50 dark:bg-neutral-700">
                    <ToolbarButton onClick={() => editor?.chain().focus().toggleBold().run()} active={editor?.isActive('bold')} title="粗体">
                      <Bold className="w-4 h-4" />
                    </ToolbarButton>
                    <ToolbarButton onClick={() => editor?.chain().focus().toggleItalic().run()} active={editor?.isActive('italic')} title="斜体">
                      <Italic className="w-4 h-4" />
                    </ToolbarButton>
                    <div className="w-px h-6 bg-gray-200 dark:bg-neutral-600 mx-1 self-center" />
                    {[1, 2, 3].map((level) => (
                      <ToolbarButton
                        key={level}
                        onClick={() => editor?.chain().focus().toggleHeading({ level: level as 1 | 2 | 3 }).run()}
                        active={editor?.isActive('heading', { level })}
                        title={`H${level}`}
                      >
                        <span className="text-xs font-bold">H{level}</span>
                      </ToolbarButton>
                    ))}
                    <div className="w-px h-6 bg-gray-200 dark:bg-neutral-600 mx-1 self-center" />
                    <ToolbarButton onClick={() => editor?.chain().focus().toggleBulletList().run()} active={editor?.isActive('bulletList')} title="无序列表">
                      <List className="w-4 h-4" />
                    </ToolbarButton>
                    <ToolbarButton onClick={() => editor?.chain().focus().toggleOrderedList().run()} active={editor?.isActive('orderedList')} title="有序列表">
                      <ListOrdered className="w-4 h-4" />
                    </ToolbarButton>
                    <ToolbarButton onClick={() => editor?.chain().focus().toggleBlockquote().run()} active={editor?.isActive('blockquote')} title="引用">
                      <Quote className="w-4 h-4" />
                    </ToolbarButton>
                    <ToolbarButton onClick={() => editor?.chain().focus().toggleCodeBlock().run()} active={editor?.isActive('codeBlock')} title="代码块">
                      <Code className="w-4 h-4" />
                    </ToolbarButton>
                    <div className="w-px h-6 bg-gray-200 dark:bg-neutral-600 mx-1 self-center" />
                    <ToolbarButton onClick={() => editor?.chain().focus().undo().run()} title="撤销">
                      <Undo className="w-4 h-4" />
                    </ToolbarButton>
                    <ToolbarButton onClick={() => editor?.chain().focus().redo().run()} title="重做">
                      <Redo className="w-4 h-4" />
                    </ToolbarButton>
                  </div>
                  <EditorContent editor={editor} className="flex-1 overflow-auto" />
                </>
              ) : (
                <div className="flex-1 flex flex-col overflow-hidden">
                  <MarkdownEditor
                    value={markdownContent ?? ''}
                    onChange={(val) => setMarkdownContent(val ?? '')}
                    height="100%"
                    placeholder="# 文章内容..."
                  />
                </div>
              )}
            </div>
          </div>

          {/* 右侧设置面板（固定宽度，可滚动） */}
          <div className="w-72 shrink-0 border-l border-gray-200 dark:border-neutral-700 overflow-y-auto p-4 bg-gray-100 dark:bg-neutral-900">
            <SettingsPanel />
          </div>
        </div>
      </div>
    )
  }

  // ===== 普通模式（加宽：去掉 max-w-5xl，使用更宽布局） =====
  return (
    <div className="space-y-5">
      {/* 顶部工具栏 */}
      <TopBar />

      <div className="grid grid-cols-1 xl:grid-cols-4 gap-5">
        {/* ===== 主编辑区（占 3/4） ===== */}
        <div className="xl:col-span-3">
          <EditorArea />
        </div>

        {/* ===== 右侧设置面板（占 1/4） ===== */}
        <div className="xl:col-span-1">
          <SettingsPanel />
        </div>
      </div>
    </div>
  )
}

/** 编辑器工具栏按钮 */
function ToolbarButton({
  onClick,
  active,
  children,
  title,
}: {
  onClick: () => void
  active?: boolean
  children: React.ReactNode
  title?: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      className={`p-1.5 rounded-lg transition-colors ${active
        ? 'bg-blue-100 dark:bg-blue-600/40 text-blue-700 dark:text-blue-300'
        : 'text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-neutral-600 hover:text-gray-700 dark:hover:text-gray-200'
        }`}
    >
      {children}
    </button>
  )
}
