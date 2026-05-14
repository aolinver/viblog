/**
 * 文章编辑器页面（新建/编辑）
 * 修复：分离 params 解析和表单初始化，避免 re-render 导致输入框失去焦点
 */
'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { useEditor } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Image from '@tiptap/extension-image'
import { postAPI, tagAPI, pluginAPI, CreatePostRequest, UpdatePostRequest, Tag } from '@/lib/api'
import toast from 'react-hot-toast'
import { Save, Send, Eye, ArrowLeft, Link2, ImageIcon, Minus, Loader2, X, Plus, Maximize2, Minimize2 } from 'lucide-react'
import { marked } from 'marked'
import EditorArea, { EditorFormData } from '@/components/editor-area'

// ============================================================
// 工具函数
// ============================================================

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^\w-]/g, '')
    .replace(/--+/g, '-')
    .replace(/^-+|-+$/g, '')
}

// ============================================================
// 主编辑器组件
// ============================================================

export default function PostEditorPage() {
  const router = useRouter()
  const params = useParams()
  const postId = params?.id as string
  const isNew = postId === 'new'
  const numericPostId = isNew ? null : parseInt(postId)

  const queryClient = useQueryClient()

  // 状态 - 这些不会导致表单重置
  const [selectedTagIds, setSelectedTagIds] = useState<number[]>([])
  const [isFeatured, setIsFeatured] = useState(false)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [editorMode, setEditorMode] = useState<'wysiwyg' | 'markdown'>('wysiwyg')
  const [markdownContent, setMarkdownContent] = useState('')
  // 稳定的 onChange handler，避免 MarkdownEditor 因 prop 引用变化而重新初始化
  const handleMarkdownChange = useCallback((val: string | undefined) => {
    setMarkdownContent(val ?? '')
  }, [])
  const [showAddTag, setShowAddTag] = useState(false)
  const [newTagName, setNewTagName] = useState('')
  const [newTagColor, setNewTagColor] = useState('#3b82f6')

  // 用于初始化表单的 ref - 避免 useEffect 依赖问题
  const formInitRef = useRef<{
    title: string
    excerpt: string
    cover_image: string
    slug: string
    tags: number[]
    featured: boolean
  } | null>(null)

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

  // 获取现有文章（编辑模式）- 仅获取数据，不影响表单
  const { data: existingPost, isLoading: isLoadingPost } = useQuery({
    queryKey: ['post', numericPostId],
    queryFn: () => numericPostId ? postAPI.getById(numericPostId) : null,
    enabled: !isNew && !!numericPostId,
  })

  // 获取所有标签
  const { data: tagsData } = useQuery({
    queryKey: ['tags'],
    queryFn: tagAPI.list,
  })
  const allTags = tagsData?.data || []

  // 获取插件列表，检查 markdown 插件是否激活
  const { data: pluginsData } = useQuery({
    queryKey: ['plugins'],
    queryFn: pluginAPI.list,
  })
  const markdownPluginActive = pluginsData?.data?.find(
    (p: { name: string }) => p.name === 'markdown_editor'
  )?.is_active ?? false

  // 当 Markdown 插件停用时，强制切回富文本模式
  useEffect(() => {
    if (!markdownPluginActive && editorMode === 'markdown') {
      // 保存当前 Markdown 内容（临时）
      const content = markdownContent || ''
      setEditorMode('wysiwyg')
      requestAnimationFrame(() => {
        const html = marked.parse(content) as string
        editor?.commands.setContent(html)
      })
    }
  }, [markdownPluginActive])

  // 当文章加载完成时，初始化表单数据（仅在首次加载时执行）
  useEffect(() => {
    if (existingPost?.data && !formInitRef.current) {
      const post = existingPost.data
      formInitRef.current = {
        title: post.title || '',
        excerpt: post.excerpt || '',
        cover_image: post.cover_image || '',
        slug: post.slug || '',
        tags: post.tags?.map(t => t.id) || [],
        featured: post.is_featured || false,
      }
      // 设置标签初始值
      setSelectedTagIds(formInitRef.current.tags)
      setIsFeatured(formInitRef.current.featured)
      // 设置富文本编辑器内容
      if (editorInstanceRef.current) {
        editorInstanceRef.current.commands.setContent(post.content || '')
      }
    }
  }, [existingPost])

  // 富文本编辑器 - 使用 ref 保持稳定引用
  const editorInstanceRef = useRef<ReturnType<typeof useEditor>>(null)

  // 使用 useMemo 稳定 editor 配置
  // StarterKit 已内置 Link 扩展，通过 configure() 自定义其行为
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        // StarterKit 内置 Link，配置 openOnClick: false 避免点击跳转
        link: { openOnClick: false },
      }),
      Image.configure({ inline: false }),
    ],
    editorProps: {
      attributes: {
        class: 'prose prose-gray dark:prose-invert max-w-none focus:outline-none min-h-[400px] p-6',
      },
    },
    onUpdate: ({ editor }) => {
      // 内容变化时不需要额外处理
    },
  }, []) // 空依赖数组，只创建一次

  // 将 editor 赋值给 ref
  editorInstanceRef.current = editor

  // 表单 - 使用稳定的初始值
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<EditorFormData>({
    // 首次加载时使用 formInitRef，之后使用表单输入的值
    values: formInitRef.current ? {
      title: formInitRef.current.title,
      excerpt: formInitRef.current.excerpt,
      cover_image: formInitRef.current.cover_image,
      slug: formInitRef.current.slug,
    } : undefined,
    defaultValues: {
      title: '',
      excerpt: '',
      cover_image: '',
      slug: '',
    },
  })

  // 创建标签
  const createTagMutation = useMutation({
    mutationFn: (data: { name: string; color: string }) => tagAPI.create(data),
    onSuccess: (res) => {
      if (res.code === 0) {
        toast.success('标签创建成功！')
        queryClient.invalidateQueries({ queryKey: ['tags'] })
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
      queryClient.invalidateQueries({ queryKey: ['post', numericPostId] })
      queryClient.invalidateQueries({ queryKey: ['admin', 'posts'] })
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.msg || '保存失败')
    },
  })

  // 发布文章
  const publishMutation = useMutation({
    mutationFn: () => postAPI.publish(numericPostId!),
    onSuccess: () => {
      toast.success('文章已发布！')
      queryClient.invalidateQueries({ queryKey: ['admin', 'posts'] })
    },
  })

  const onSave = handleSubmit(async (formData) => {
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
    } else if (numericPostId) {
      updateMutation.mutate({ id: numericPostId, data: requestData })
    }
  })

  const isPending = createMutation.isPending || updateMutation.isPending

  // 加载状态
  if (!isNew && isLoadingPost) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-6 h-6 animate-spin text-blue-500" />
      </div>
    )
  }

  const post = existingPost?.data

  // ============================================================
  // 顶部操作栏
  // ============================================================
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
      {!isNew && numericPostId && (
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

  // ============================================================
  // 右侧设置面板
  // ============================================================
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
            const selected = selectedTagIds.includes(tag.id)
            return (
              <button
                key={tag.id}
                type="button"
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
          placeholder="输入文章摘要（不填则自动从内容提取）"
          rows={4}
          className="w-full text-sm text-gray-700 dark:text-gray-200
                     placeholder-gray-300 dark:placeholder-gray-500
                     bg-transparent resize-none focus:outline-none
                     border border-gray-200 dark:border-neutral-600 rounded-xl p-3
                     focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400 focus:border-transparent"
        />
      </div>

      {/* Slug */}
      <div className="bg-white dark:bg-neutral-800 rounded-2xl shadow-sm border border-gray-200 dark:border-neutral-700 p-5">
        <h3 className="font-semibold text-gray-800 dark:text-gray-100 mb-1">URL 别名 (Slug)</h3>
        <p className="text-xs text-gray-400 dark:text-gray-500 mb-3">留空则根据标题自动生成</p>
        <input
          {...register('slug')}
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
          placeholder="输入图片 URL"
          className="w-full text-sm bg-transparent border border-gray-200 dark:border-neutral-600
                     text-gray-800 dark:text-gray-100 rounded-xl px-3 py-2.5
                     focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400"
        />
      </div>

      {/* 精选 */}
      <div className="bg-white dark:bg-neutral-800 rounded-2xl shadow-sm border border-gray-200 dark:border-neutral-700 p-5">
        <label className="flex items-center gap-3 cursor-pointer">
          <button
            type="button"
            onClick={() => setIsFeatured(!isFeatured)}
            className={`relative w-10 h-5.5 rounded-full transition-colors ${isFeatured ? 'bg-blue-600 dark:bg-blue-500' : 'bg-gray-200 dark:bg-neutral-600'}`}
          >
            <div className={`absolute top-0.5 w-4.5 h-4.5 bg-white rounded-full shadow
                             transition-transform ${isFeatured ? 'translate-x-5' : 'translate-x-0.5'}`}
            />
          </button>
          <span className="text-sm font-medium text-gray-700 dark:text-gray-200">设为精选文章</span>
        </label>
        <p className="text-xs text-gray-400 dark:text-gray-500 mt-1.5">精选文章会在首页置顶展示</p>
      </div>
    </div>
  )

  // ============================================================
  // 全屏模式
  // ============================================================
  if (isFullscreen) {
    return (
      <div className="fixed inset-0 z-50 bg-gray-100 dark:bg-neutral-900 flex flex-col overflow-hidden">
        {/* 全屏顶栏 */}
        <div className="shrink-0 bg-white dark:bg-neutral-800 border-b border-gray-200 dark:border-neutral-700 px-6 py-3 shadow-sm">
          <TopBar />
        </div>

        {/* 全屏内容区 */}
        <div className="flex flex-1 overflow-hidden">
          {/* 编辑区 */}
          <div className="flex-1 flex flex-col overflow-hidden p-6">
            <EditorArea
              register={register}
              errors={errors}
              editorMode={editorMode}
              setEditorMode={setEditorMode}
              markdownContent={markdownContent}
              handleMarkdownChange={handleMarkdownChange}
              isFullscreen={true}
              editor={editor}
              markdownPluginActive={markdownPluginActive}
            />
          </div>

          {/* 右侧设置面板 */}
          <div className="w-72 shrink-0 border-l border-gray-200 dark:border-neutral-700 overflow-y-auto p-4 bg-gray-100 dark:bg-neutral-900">
            <SettingsPanel />
          </div>
        </div>
      </div>
    )
  }

  // ============================================================
  // 普通模式
  // ============================================================
  return (
    <div className="space-y-5">
      <TopBar />

      <div className="grid grid-cols-1 xl:grid-cols-4 gap-5">
        {/* 主编辑区 */}
        <div className="xl:col-span-3">
          <EditorArea
            register={register}
            errors={errors}
            editorMode={editorMode}
            setEditorMode={setEditorMode}
            markdownContent={markdownContent}
            handleMarkdownChange={handleMarkdownChange}
            isFullscreen={false}
            editor={editor}
            markdownPluginActive={markdownPluginActive}
          />
        </div>

        {/* 右侧设置面板 */}
        <div className="xl:col-span-1">
          <SettingsPanel />
        </div>
      </div>
    </div>
  )
}
