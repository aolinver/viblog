/**
 * 系统设置页
 */
'use client'

import { useQuery, useMutation } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { settingAPI } from '@/lib/api'
import { Save, Loader2 } from 'lucide-react'
import toast from 'react-hot-toast'
import { useEffect } from 'react'

interface SettingsFormData {
  site_title: string
  site_description: string
  site_url: string
  icp_number: string
  footer_text: string
  posts_per_page: string
  allow_comments: string
  comment_moderation: string
}

export default function SettingsPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['settings', 'admin'],
    queryFn: settingAPI.getAll,
  })

  const settings = data?.data || {}

  const { register, handleSubmit, reset } = useForm<SettingsFormData>()

  useEffect(() => {
    if (settings && Object.keys(settings).length > 0) {
      reset({
        site_title: settings.site_title || 'Viblog',
        site_description: settings.site_description || '',
        site_url: settings.site_url || 'http://localhost:3000',
        icp_number: settings.icp_number || '',
        footer_text: settings.footer_text || '',
        posts_per_page: settings.posts_per_page || '10',
        allow_comments: settings.allow_comments || 'true',
        comment_moderation: settings.comment_moderation || 'true',
      })
    }
  }, [settings, reset])

  const saveMutation = useMutation({
    mutationFn: (data: Record<string, string>) => settingAPI.batchUpdate(data),
    onSuccess: () => toast.success('设置保存成功！'),
    onError: () => toast.error('保存失败'),
  })

  const onSubmit = handleSubmit((data) => {
    saveMutation.mutate(data as unknown as Record<string, string>)
  })

  if (isLoading) {
    return (
      <div className="flex justify-center py-16">
        <Loader2 className="w-6 h-6 animate-spin text-gray-400 dark:text-neutral-500" />
      </div>
    )
  }

  const inputClass = `w-full px-3 py-2.5 border border-gray-200 dark:border-neutral-700 rounded-xl text-sm
                      bg-white dark:bg-neutral-800 text-gray-800 dark:text-gray-200
                      placeholder-gray-400 dark:placeholder-neutral-500
                      focus:outline-none focus:ring-2 focus:ring-neutral-400 dark:focus:ring-neutral-600 focus:border-transparent`

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">系统设置</h1>
      </div>

      <form onSubmit={onSubmit} className="space-y-5">
        {/* 基础信息 */}
        <SettingSection title="博客基础信息">
          <FormField label="博客名称 *" htmlFor="site_title">
            <input {...register('site_title', { required: true })} id="site_title" className={inputClass} placeholder="我的博客" />
          </FormField>
          <FormField label="博客描述" htmlFor="site_description">
            <textarea {...register('site_description')} id="site_description" rows={3} className={inputClass + ' resize-none'} placeholder="博客简短描述，用于 SEO" />
          </FormField>
          <FormField label="博客地址" htmlFor="site_url">
            <input {...register('site_url')} id="site_url" className={inputClass} placeholder="https://example.com" />
          </FormField>
        </SettingSection>

        {/* 内容设置 */}
        <SettingSection title="内容设置">
          <FormField label="每页文章数" htmlFor="posts_per_page">
            <input {...register('posts_per_page')} id="posts_per_page" type="number" min="1" max="50" className={inputClass} />
          </FormField>
          <FormField label="允许评论" htmlFor="allow_comments">
            <select {...register('allow_comments')} id="allow_comments" className={inputClass}>
              <option value="true">开启</option>
              <option value="false">关闭</option>
            </select>
          </FormField>
          <FormField label="评论审核" htmlFor="comment_moderation">
            <select {...register('comment_moderation')} id="comment_moderation" className={inputClass}>
              <option value="true">需要审核</option>
              <option value="false">自动通过</option>
            </select>
          </FormField>
        </SettingSection>

        {/* 页脚设置 */}
        <SettingSection title="页脚与备案">
          <FormField label="ICP备案号" htmlFor="icp_number">
            <input {...register('icp_number')} id="icp_number" className={inputClass} placeholder="京ICP备XXXXXXXX号" />
          </FormField>
          <FormField label="页脚文字" htmlFor="footer_text">
            <input {...register('footer_text')} id="footer_text" className={inputClass} placeholder="版权信息等" />
          </FormField>
        </SettingSection>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saveMutation.isPending}
            className="flex items-center gap-2 px-6 py-3
                       bg-neutral-800 dark:bg-neutral-200 text-white dark:text-neutral-900
                       font-semibold rounded-xl
                       hover:bg-neutral-700 dark:hover:bg-neutral-300
                       disabled:opacity-60 transition-colors"
          >
            {saveMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            保存设置
          </button>
        </div>
      </form>
    </div>
  )
}

function SettingSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="bg-white dark:bg-neutral-900 rounded-2xl shadow-sm border border-gray-200 dark:border-neutral-800 overflow-hidden">
      <div className="px-5 py-3 border-b border-gray-100 dark:border-neutral-800 bg-gray-50 dark:bg-neutral-800/60">
        <h2 className="font-semibold text-gray-800 dark:text-gray-200">{title}</h2>
      </div>
      <div className="p-5 space-y-4">{children}</div>
    </div>
  )
}

function FormField({ label, htmlFor, children }: {
  label: string
  htmlFor: string
  children: React.ReactNode
}) {
  return (
    <div className="grid grid-cols-[minmax(0,8rem)_1fr] gap-x-5 items-start">
      <label htmlFor={htmlFor} className="text-sm font-medium text-gray-700 dark:text-gray-300 pt-2.5 whitespace-nowrap">
        {label}
      </label>
      <div>{children}</div>
    </div>
  )
}
