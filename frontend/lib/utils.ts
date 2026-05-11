/**
 * 工具函数
 */
import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'
import { formatDistanceToNow, format } from 'date-fns'
import { zhCN } from 'date-fns/locale'

/** 合并 Tailwind 类名（处理冲突） */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/** 格式化日期 */
export function formatDate(date: string | Date): string {
  return format(new Date(date), 'yyyy年MM月dd日', { locale: zhCN })
}

/** 相对时间（如"3天前"） */
export function timeAgo(date: string | Date): string {
  return formatDistanceToNow(new Date(date), { locale: zhCN, addSuffix: true })
}

/** 截断文本 */
export function truncate(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text
  return text.slice(0, maxLength) + '...'
}

/** 从 markdown 内容中提取纯文本摘要 */
export function extractExcerpt(content: string, maxLength = 150): string {
  // 移除 Markdown 标记
  const text = content
    .replace(/#{1,6}\s/g, '')    // 移除标题
    .replace(/\*\*(.*?)\*\*/g, '$1') // 移除粗体
    .replace(/\*(.*?)\*/g, '$1')    // 移除斜体
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1') // 移除链接
    .replace(/`[^`]+`/g, '')        // 移除代码
    .replace(/\n+/g, ' ')           // 换行转空格
    .trim()
  return truncate(text, maxLength)
}

/** 生成随机颜色（用于标签） */
export function randomColor(): string {
  const colors = [
    '#3B82F6', '#EF4444', '#10B981', '#F59E0B',
    '#8B5CF6', '#EC4899', '#06B6D4', '#84CC16',
  ]
  return colors[Math.floor(Math.random() * colors.length)]
}
