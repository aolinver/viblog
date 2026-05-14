/**
 * EditorArea — 文章编辑器主体区域
 *
 * 独立组件 + React.memo：隔绝父组件状态波动导致的连锁重新渲染，
 * 确保 Markdown 编辑器只在相关 props 真正变化时才重新渲染。
 */
'use client'

import { memo } from 'react'
import { EditorContent, Editor } from '@tiptap/react'
import { UseFormRegister, FieldErrors } from 'react-hook-form'
import { FileCode, Bold, Italic, List, ListOrdered, Quote, Code, Undo, Redo } from 'lucide-react'
import { marked } from 'marked'
import MarkdownEditor from '@/components/markdown-editor'
import { ToolbarButton } from '@/components/toolbar-button'

// Form field types used in the editor
export interface EditorFormData {
  title: string
  excerpt: string
  cover_image: string
  slug: string
}

interface EditorAreaProps {
  // 表单
  register: UseFormRegister<EditorFormData>
  errors: FieldErrors<EditorFormData>
  // 编辑器模式
  editorMode: 'wysiwyg' | 'markdown'
  setEditorMode: (mode: 'wysiwyg' | 'markdown') => void
  // Markdown 模式
  markdownContent: string
  handleMarkdownChange: (val: string | undefined) => void
  // 全屏
  isFullscreen: boolean
  // Tiptap 实例
  editor: Editor | null
  // 插件状态
  markdownPluginActive: boolean
}

const EditorArea = memo(function EditorArea({
  register,
  errors,
  editorMode,
  setEditorMode,
  markdownContent,
  handleMarkdownChange,
  isFullscreen,
  editor,
  markdownPluginActive,
}: EditorAreaProps) {
  // WYSIWYG → Markdown：HTML 转 Markdown
  const switchToMarkdown = () => {
    const html = editor?.getHTML() || ''
    import('turndown').then(({ default: TurndownService }) => {
      const turndown = new TurndownService({
        headingStyle: 'atx',
        bulletListMarker: '-',
        codeBlockStyle: 'fenced',
      })
      turndown.addRule('image', {
        filter: 'img',
        replacement: (content, node) => {
          const src = (node as HTMLElement).getAttribute('src') || ''
          const alt = (node as HTMLElement).getAttribute('alt') || ''
          return `![${alt}](${src})`
        },
      })
      const markdown = turndown.turndown(html)
      handleMarkdownChange(markdown || '')
      setEditorMode('markdown')
    })
  }

  // Markdown → WYSIWYG：Markdown 转 HTML
  const switchToWysiwyg = () => {
    const content = markdownContent || ''
    setEditorMode('wysiwyg')
    requestAnimationFrame(() => {
      const html = marked.parse(content) as string
      editor?.commands.setContent(html)
    })
  }

  return (
    <div className="space-y-4">
      {/* 标题 */}
      <div className="bg-white dark:bg-neutral-800 rounded-2xl shadow-sm border border-gray-200 dark:border-neutral-700 p-5">
        <input
          {...register('title', { required: '请输入文章标题' })}
          placeholder="输入文章标题..."
          className="w-full text-2xl font-bold text-gray-900 dark:text-gray-100
                     placeholder-gray-300 dark:placeholder-gray-500
                     bg-transparent focus:outline-none border-b border-transparent
                     focus:border-gray-200 dark:focus:border-neutral-600 pb-2"
        />
        {errors.title && (
          <p className="text-red-500 text-xs mt-1">{String(errors.title.message)}</p>
        )}
      </div>

      {/* 编辑器：WYSIWYG 或 Markdown */}
      {editorMode === 'wysiwyg' ? (
        <div className={`bg-white dark:bg-neutral-800 rounded-2xl shadow-sm border border-gray-200 dark:border-neutral-700 overflow-hidden
                        ${isFullscreen ? 'flex flex-col flex-1' : ''}`}>
          <div className="flex flex-wrap gap-0.5 p-2 border-b border-gray-200 dark:border-neutral-700 bg-gray-50 dark:bg-neutral-700">
            {/* 编辑器模式切换 */}
            {markdownPluginActive && (
              <>
                <button
                  onClick={switchToMarkdown}
                  className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs rounded-lg transition-colors
                             text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-neutral-600 hover:text-gray-700 dark:hover:text-gray-200"
                  title="切换为 Markdown 模式"
                >
                  <FileCode className="w-3.5 h-3.5" />
                  <span>Markdown</span>
                </button>
                <div className="w-px h-6 bg-gray-200 dark:bg-neutral-600 mx-1 self-center" />
              </>
            )}

            <ToolbarButton onClick={() => editor?.chain().focus().toggleBold().run()} active={editor?.isActive('bold')} title="粗体 (Ctrl+B)">
              <Bold className="w-4 h-4" />
            </ToolbarButton>
            <ToolbarButton onClick={() => editor?.chain().focus().toggleItalic().run()} active={editor?.isActive('italic')} title="斜体 (Ctrl+I)">
              <Italic className="w-4 h-4" />
            </ToolbarButton>
            <div className="w-px h-6 bg-gray-200 dark:bg-neutral-600 mx-1 self-center" />
            {[1, 2, 3].map((level) => (
              <ToolbarButton
                key={level}
                onClick={() => editor?.chain().focus().toggleHeading({ level: level as 1 | 2 | 3 }).run()}
                active={editor?.isActive('heading', { level })}
                title={`标题 ${level}`}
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
            <ToolbarButton onClick={() => editor?.chain().focus().undo().run()} title="撤销 (Ctrl+Z)">
              <Undo className="w-4 h-4" />
            </ToolbarButton>
            <ToolbarButton onClick={() => editor?.chain().focus().redo().run()} title="重做 (Ctrl+Y)">
              <Redo className="w-4 h-4" />
            </ToolbarButton>
          </div>

          <EditorContent
            editor={editor}
            className={isFullscreen ? 'flex-1 overflow-auto' : 'min-h-[500px]'}
          />
        </div>
      ) : (
        <div className={`bg-white dark:bg-neutral-800 rounded-2xl shadow-sm border border-gray-200 dark:border-neutral-700 overflow-hidden
                        ${isFullscreen ? 'flex flex-col flex-1' : ''}`}>
          {/* Markdown 模式工具栏 */}
          <div className="flex flex-wrap gap-0.5 p-2 border-b border-gray-200 dark:border-neutral-700 bg-gray-50 dark:bg-neutral-700">
            <button
              onClick={switchToWysiwyg}
              className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs rounded-lg transition-colors
                         bg-blue-100 dark:bg-blue-600/40 text-blue-700 dark:text-blue-300
                         border border-blue-200 dark:border-blue-800"
              title="切换为富文本模式"
            >
              <FileCode className="w-3.5 h-3.5" />
              <span>富文本</span>
            </button>
            <div className="flex-1" />
            <span className="text-xs text-gray-400 dark:text-gray-500 self-center mr-2">
              使用 Markdown 语法编辑
            </span>
          </div>
          <MarkdownEditor
            value={markdownContent}
            onChange={handleMarkdownChange}
            height={isFullscreen ? '100%' : 480}
            placeholder="# 文章标题

在这里输入 Markdown 内容..."
          />
        </div>
      )}
    </div>
  )
})

export default EditorArea
