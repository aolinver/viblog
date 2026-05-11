/**
 * 标签管理页
 */
'use client'

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { tagAPI, Tag } from '@/lib/api'
import { Plus, Edit, Trash2, Save, X, Loader2 } from 'lucide-react'
import toast from 'react-hot-toast'
import { randomColor } from '@/lib/utils'

interface TagFormData {
  name: string
  slug: string
  description: string
  color: string
}

export default function TagsManagePage() {
  const queryClient = useQueryClient()
  const [editingTag, setEditingTag] = useState<Tag | null>(null)
  const [showForm, setShowForm] = useState(false)

  const { data, isLoading } = useQuery({
    queryKey: ['tags', 'admin'],
    queryFn: tagAPI.list,
  })
  const tags = data?.data || []

  const { register, handleSubmit, reset, setValue, watch, formState: { errors } } = useForm<TagFormData>({
    defaultValues: { color: randomColor() },
  })

  const colorValue = watch('color')

  const createMutation = useMutation({
    mutationFn: tagAPI.create,
    onSuccess: () => {
      toast.success('标签创建成功')
      queryClient.invalidateQueries({ queryKey: ['tags'] })
      reset({ color: randomColor() })
      setShowForm(false)
    },
    onError: (e: any) => toast.error(e.response?.data?.msg || '创建失败'),
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<Tag> }) => tagAPI.update(id, data),
    onSuccess: () => {
      toast.success('标签更新成功')
      queryClient.invalidateQueries({ queryKey: ['tags'] })
      setEditingTag(null)
    },
    onError: () => toast.error('更新失败'),
  })

  const deleteMutation = useMutation({
    mutationFn: tagAPI.delete,
    onSuccess: () => {
      toast.success('标签已删除')
      queryClient.invalidateQueries({ queryKey: ['tags'] })
    },
    onError: () => toast.error('删除失败'),
  })

  const onSubmit = handleSubmit((data) => {
    if (editingTag) {
      updateMutation.mutate({ id: editingTag.id, data })
    } else {
      createMutation.mutate(data)
    }
  })

  const handleEdit = (tag: Tag) => {
    setEditingTag(tag)
    setShowForm(true)
    setValue('name', tag.name)
    setValue('slug', tag.slug)
    setValue('description', tag.description || '')
    setValue('color', tag.color)
  }

  const handleCancel = () => {
    setShowForm(false)
    setEditingTag(null)
    reset({ color: randomColor() })
  }

  const inputClass = `w-full px-3 py-2.5 border border-gray-200 dark:border-neutral-600 rounded-xl text-sm
                      bg-white dark:bg-neutral-700 text-gray-800 dark:text-gray-100
                      placeholder-gray-400 dark:placeholder-gray-500
                      focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400`

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">标签管理</h1>
        <button
          onClick={() => { setShowForm(true); setEditingTag(null) }}
          className="flex items-center gap-2 px-4 py-2.5
                     bg-blue-600 dark:bg-blue-500 text-white dark:text-white
                     text-sm font-semibold rounded-xl
                     hover:bg-blue-700 dark:hover:bg-blue-600 transition-colors"
        >
          <Plus className="w-4 h-4" />
          新建标签
        </button>
      </div>

      {/* 标签表单 */}
      {showForm && (
        <div className="bg-white dark:bg-neutral-800 rounded-2xl shadow-sm border border-gray-200 dark:border-neutral-700 p-6">
          <h2 className="font-semibold text-gray-800 dark:text-gray-100 mb-5">
            {editingTag ? '编辑标签' : '新建标签'}
          </h2>
          <form onSubmit={onSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-1.5">标签名称 *</label>
              <input {...register('name', { required: '请输入标签名称' })} placeholder="如：Go语言" className={inputClass} />
              {errors.name && <p className="text-red-500 text-xs mt-1">{errors.name.message}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-1.5">URL Slug</label>
              <input {...register('slug')} placeholder="如：go-lang（留空自动生成）" className={inputClass} />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-1.5">描述</label>
              <input {...register('description')} placeholder="标签描述（可选）" className={inputClass} />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-1.5">颜色</label>
              <div className="flex items-center gap-3">
                <input
                  {...register('color')}
                  type="color"
                  className="w-10 h-10 rounded-lg border border-gray-200 dark:border-neutral-600 cursor-pointer bg-transparent"
                />
                <input {...register('color')} type="text" placeholder="#3B82F6" className={inputClass + ' flex-1'} />
                <div className="w-10 h-10 rounded-xl border border-gray-200 dark:border-neutral-600 shrink-0" style={{ backgroundColor: colorValue }} />
              </div>
            </div>

            <div className="sm:col-span-2 flex justify-end gap-3">
              <button
                type="button"
                onClick={handleCancel}
                className="flex items-center gap-2 px-4 py-2 text-sm text-gray-600 dark:text-gray-400
                           border border-gray-200 dark:border-neutral-600 rounded-xl
                           hover:bg-gray-50 dark:hover:bg-neutral-700"
              >
                <X className="w-4 h-4" /> 取消
              </button>
              <button
                type="submit"
                disabled={createMutation.isPending || updateMutation.isPending}
                className="flex items-center gap-2 px-4 py-2
                           bg-blue-600 dark:bg-blue-500 text-white dark:text-white
                           text-sm font-medium rounded-xl
                           hover:bg-blue-700 dark:hover:bg-blue-600 disabled:opacity-60"
              >
                <Save className="w-4 h-4" />
                {editingTag ? '保存修改' : '创建标签'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* 标签列表 */}
      <div className="bg-white dark:bg-neutral-800 rounded-2xl shadow-sm border border-gray-200 dark:border-neutral-700 overflow-hidden">
        {isLoading ? (
          <div className="flex justify-center py-10">
            <Loader2 className="w-6 h-6 animate-spin text-gray-400 dark:text-gray-500" />
          </div>
        ) : tags.length === 0 ? (
          <div className="text-center py-12 text-gray-400 dark:text-gray-500">
            <p>还没有标签</p>
          </div>
        ) : (
          <table className="w-full">
            <thead className="bg-gray-50 dark:bg-neutral-700 border-b border-gray-200 dark:border-neutral-700">
              <tr>
                <th className="text-left text-xs font-semibold uppercase text-gray-400 dark:text-gray-500 px-6 py-3">标签</th>
                <th className="text-left text-xs font-semibold uppercase text-gray-400 dark:text-gray-500 px-4 py-3 hidden sm:table-cell">Slug</th>
                <th className="text-left text-xs font-semibold uppercase text-gray-400 dark:text-gray-500 px-4 py-3 hidden md:table-cell">描述</th>
                <th className="text-right text-xs font-semibold uppercase text-gray-400 dark:text-gray-500 px-6 py-3">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-neutral-700">
              {tags.map((tag: Tag) => (
                <tr key={tag.id} className="hover:bg-gray-50 dark:hover:bg-neutral-700">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div
                        className="w-4 h-4 rounded-full border-2"
                        style={{ backgroundColor: tag.color, borderColor: tag.color + '60' }}
                      />
                      <span
                        className="px-3 py-1 rounded-full text-sm font-medium"
                        style={{ backgroundColor: tag.color + '20', color: tag.color }}
                      >
                        {tag.name}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-4 text-sm text-gray-400 dark:text-gray-500 hidden sm:table-cell">
                    {tag.slug}
                  </td>
                  <td className="px-4 py-4 text-sm text-gray-400 dark:text-gray-500 hidden md:table-cell">
                    {tag.description || '—'}
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => handleEdit(tag)}
                        className="p-1.5 text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-neutral-600 rounded-lg"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => {
                          if (confirm(`确认删除标签「${tag.name}」？`)) deleteMutation.mutate(tag.id)
                        }}
                        className="p-1.5 text-red-400 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-lg"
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
    </div>
  )
}
