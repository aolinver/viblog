/**
 * 插件管理页
 */
'use client'

import { useState, useEffect } from 'react'
import { Puzzle, CheckCircle, XCircle, Info, RefreshCw } from 'lucide-react'
import { pluginAPI, Plugin } from '@/lib/api'

export default function PluginsPage() {
  const [plugins, setPlugins] = useState<Plugin[]>([])
  const [loading, setLoading] = useState(true)
  const [toggling, setToggling] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    loadPlugins()
  }, [])

  const loadPlugins = async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await pluginAPI.list()
      setPlugins(res.data)
    } catch (err: any) {
      setError('加载插件列表失败：' + (err?.message || '未知错误'))
    }
    setLoading(false)
  }

  const handleToggle = async (name: string, isActive: boolean) => {
    setToggling(name)
    try {
      if (isActive) {
        await pluginAPI.deactivate(name)
      } else {
        await pluginAPI.activate(name)
      }
      await loadPlugins()
    } catch (err: any) {
      alert('操作失败：' + (err?.message || '未知错误'))
    }
    setToggling(null)
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">插件管理</h1>
          <p className="text-sm text-gray-400 dark:text-neutral-500 mt-0.5">
            激活插件以扩展博客功能。插件开发文档见
            <a href="#" className="text-gray-600 dark:text-neutral-400 hover:underline mx-1">plugins/example/plugin.go</a>
          </p>
        </div>
        <button
          onClick={loadPlugins}
          disabled={loading}
          className="flex items-center gap-2 px-3 py-2 text-sm text-gray-600 dark:text-gray-400
                     hover:text-gray-800 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-neutral-800
                     rounded-xl transition-colors disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          刷新
        </button>
      </div>

      {/* 提示卡片 */}
      <div className="bg-gray-50 dark:bg-neutral-800/60 border border-gray-200 dark:border-neutral-700 rounded-2xl p-5">
        <div className="flex gap-3">
          <Info className="w-5 h-5 text-gray-500 dark:text-neutral-400 shrink-0 mt-0.5" />
          <div className="text-sm text-gray-700 dark:text-gray-300">
            <p className="font-semibold mb-1">如何开发插件？</p>
            <ol className="list-decimal list-inside space-y-1 text-gray-600 dark:text-neutral-400">
              <li>在 <code className="bg-gray-200 dark:bg-neutral-700 px-1.5 py-0.5 rounded text-gray-800 dark:text-gray-200">backend/plugins/</code> 目录下创建新目录</li>
              <li>实现 <code className="bg-gray-200 dark:bg-neutral-700 px-1.5 py-0.5 rounded text-gray-800 dark:text-gray-200">plugin.Plugin</code> 接口</li>
              <li>在 <code className="bg-gray-200 dark:bg-neutral-700 px-1.5 py-0.5 rounded text-gray-800 dark:text-gray-200">init()</code> 函数中调用 <code className="bg-gray-200 dark:bg-neutral-700 px-1.5 py-0.5 rounded text-gray-800 dark:text-gray-200">plugin.Register(CreatePlugin())</code> 自注册</li>
              <li>参考 <code className="bg-gray-200 dark:bg-neutral-700 px-1.5 py-0.5 rounded text-gray-800 dark:text-gray-200">plugins/markdown/plugin.go</code> 示例</li>
            </ol>
          </div>
        </div>
      </div>

      {/* 加载状态 */}
      {loading && plugins.length === 0 && (
        <div className="flex items-center justify-center py-16">
          <RefreshCw className="w-6 h-6 animate-spin text-gray-400" />
          <span className="ml-3 text-gray-500 dark:text-neutral-400">加载中...</span>
        </div>
      )}

      {/* 错误提示 */}
      {error && (
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-2xl p-5">
          <p className="text-red-600 dark:text-red-400 text-sm">{error}</p>
        </div>
      )}

      {/* 空状态 */}
      {!loading && !error && plugins.length === 0 && (
        <div className="text-center py-16 text-gray-400 dark:text-neutral-500">
          <Puzzle className="w-12 h-12 mx-auto mb-3 opacity-30" />
          <p>暂无插件</p>
          <p className="text-xs mt-1">在 backend/plugins/ 目录下创建插件即可自动显示</p>
        </div>
      )}

      {/* 插件列表 */}
      {!loading && plugins.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2">
          {plugins.map((plugin) => (
            <div
              key={plugin.name}
              className={`bg-white dark:bg-neutral-900 rounded-2xl shadow-sm border p-5 transition-all
                          ${plugin.is_active
                ? 'border-green-200 dark:border-green-900/40'
                : 'border-gray-200 dark:border-neutral-800'}`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center
                                    ${plugin.is_active
                      ? 'bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400'
                      : 'bg-gray-50 dark:bg-neutral-800 text-gray-400 dark:text-neutral-500'}`}>
                    <Puzzle className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-800 dark:text-gray-200">{plugin.display_name}</h3>
                    <p className="text-xs text-gray-400 dark:text-neutral-500">
                      v{plugin.version} · by {plugin.author}
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => handleToggle(plugin.name, plugin.is_active)}
                  disabled={toggling === plugin.name}
                  className={`shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium
                              transition-colors disabled:opacity-60
                              ${plugin.is_active
                      ? 'bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-400 hover:bg-red-50 dark:hover:bg-red-900/20 hover:text-red-600 dark:hover:text-red-400'
                      : 'bg-gray-100 dark:bg-neutral-800 text-gray-600 dark:text-neutral-400 hover:bg-green-50 dark:hover:bg-green-900/20 hover:text-green-700 dark:hover:text-green-400'
                    }`}
                >
                  {toggling === plugin.name ? (
                    <span className="inline-block w-3 h-3 border-2 border-current border-t-transparent rounded-full animate-spin" />
                  ) : plugin.is_active ? (
                    <CheckCircle className="w-3.5 h-3.5" />
                  ) : (
                    <XCircle className="w-3.5 h-3.5" />
                  )}
                  {plugin.is_active ? '已激活' : '未激活'}
                </button>
              </div>

              <p className="text-sm text-gray-500 dark:text-neutral-400 mt-3 leading-relaxed">
                {plugin.description}
              </p>

              <div className="flex items-center gap-2 mt-3 pt-3 border-t border-gray-100 dark:border-neutral-800">
                <span className="font-mono text-xs text-gray-400 dark:text-neutral-500 bg-gray-50 dark:bg-neutral-800 px-2 py-1 rounded">
                  {plugin.name}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
