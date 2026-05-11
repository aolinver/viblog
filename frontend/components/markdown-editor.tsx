/**
 * MarkdownEditor — 基于 @uiw/react-md-editor 的 Markdown 编辑器组件
 *
 * 特性：
 * - 左右分栏（编辑 + 实时预览）
 * - 自动适配暗色/亮色主题
 * - 与后台设计风格统一（圆角、边框、配色）
 * - 支持全屏模式
 */
'use client'

import dynamic from 'next/dynamic'
import { useTheme } from '@/components/theme-provider'
import { useState, useEffect } from 'react'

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
  height = 400,
  preview = 'live',
}: MarkdownEditorProps) {
  const { isDark } = useTheme()
  const [mounted, setMounted] = useState(false)

  // 等待客户端挂载后渲染（避免 SSR/hydration 不一致）
  useEffect(() => {
    setMounted(true)
  }, [])

  if (!mounted) {
    return (
      <div className="w-full rounded-xl border border-gray-200 dark:border-neutral-700 bg-gray-50 dark:bg-neutral-800 animate-pulse" style={{ height }}>
        &nbsp;
      </div>
    )
  }

  return (
    <div data-color-mode={isDark ? 'dark' : 'light'}>
      <MDEditor
        value={value}
        onChange={(val) => onChange(val ?? '')}
        height={height}
        preview={preview}
        data-color-mode={isDark ? 'dark' : 'light'}
        visibleDragbar={false}
        extraCommands={[
          {
            name: 'help',
            keyCommand: 'markdown-help',
            buttonProps: { 'aria-label': 'Markdown 帮助', title: 'Markdown 快捷键帮助' },
            icon: (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10" />
                <path d="M9.09 9a3 3 0 015.83 1c0 2-3 3-3 3" />
                <line x1="12" y1="17" x2="12.01" y2="17" />
              </svg>
            ),
            execute: () => {
              window.open('https://www.markdownguide.org/basic-syntax/', '_blank')
            },
          },
        ]}
      />
    </div>
  )
}
