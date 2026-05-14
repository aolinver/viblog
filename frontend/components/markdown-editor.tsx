/**
 * MarkdownEditor — 基于 @uiw/react-md-editor 的 Markdown 编辑器组件
 *
 * 特性：
 * - 左右分栏（编辑 + 实时预览）
 * - 自动适配暗色/亮色主题
 * - 与后台设计风格统一（圆角、边框、配色）
 * - 支持全屏模式
 * - 样式与 Tiptap 富文本编辑器保持一致
 */
'use client'

import dynamic from 'next/dynamic'
import { useTheme } from '@/components/theme-provider'
import { useState, useEffect, useRef } from 'react'

// 动态导入，避免 SSR 问题
const MDEditor = dynamic(
  () => import('@uiw/react-md-editor').then((mod) => mod.default),
  { ssr: false }
)

interface MarkdownEditorProps {
  value: string
  onChange: (value: string | undefined) => void
  height?: number | string
  /** 是否启用预览区域（默认 live） */
  preview?: 'edit' | 'preview' | 'live'
  placeholder?: string
  className?: string
}

export default function MarkdownEditor({
  value,
  onChange,
  height = 500,
  preview = 'live',
}: MarkdownEditorProps) {
  const { isDark } = useTheme()
  const [mounted, setMounted] = useState(false)
  // 用 ref 缓存初始主题色，后续不响应 isDark 变化
  // 避免 MDEditor 因 theme prop 变化而重新初始化内部编辑器导致输入框失焦
  const isDarkRef = useRef(isDark)

  // 等待客户端挂载后渲染（避免 SSR/hydration 不一致）
  useEffect(() => {
    setMounted(true)
  }, [])

  if (!mounted) {
    return (
      <div
        className="w-full rounded-2xl border border-gray-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 animate-pulse"
        style={{ height: typeof height === 'number' ? height : 500 }}
      />
    )
  }

  const currentIsDark = isDarkRef.current

  return (
    <div
      data-color-mode={currentIsDark ? 'dark' : 'light'}
      className="w-full h-full"
    >
      <MDEditor
        value={value}
        onChange={onChange}
        height={height}
        preview={preview}
        data-color-mode={currentIsDark ? 'dark' : 'light'}
        visibleDragbar={false}
        hideToolbar={false}
        textareaProps={{
          placeholder: '在这里输入 Markdown 内容...',
        }}
        previewOptions={{
          className: 'prose prose-gray dark:prose-invert max-w-none',
        }}
        style={{
          borderRadius: '1rem',
          border: '1px solid transparent',
          height: typeof height === 'number' ? `${height}px` : height,
          backgroundColor: 'transparent',
          boxShadow: 'none',
        }}
      />
    </div>
  )
}
