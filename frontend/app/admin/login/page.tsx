/**
 * 后台登录页
 */
'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import toast from 'react-hot-toast'
import { authAPI } from '@/lib/api'
import { useAuthStore } from '@/lib/store'
import { Eye, EyeOff, Pen, Loader2, Sun, Moon } from 'lucide-react'

// 表单验证 Schema（使用 Zod）
const loginSchema = z.object({
  username: z.string().min(1, '请输入用户名'),
  password: z.string().min(1, '请输入密码'),
})

type LoginFormData = z.infer<typeof loginSchema>

export default function LoginPage() {
  const router = useRouter()
  const { setAuth } = useAuthStore()
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [isDark, setIsDark] = useState(false)

  // 初始化：从 localStorage 读取暗色偏好，同步 .dark class 到 <html>
  useEffect(() => {
    const stored = localStorage.getItem('viblog-dark')
    const dark = stored === 'true' || (!stored && window.matchMedia('(prefers-color-scheme: dark)').matches)
    setIsDark(dark)
    document.documentElement.classList.toggle('dark', dark)
  }, [])

  const toggleDark = () => {
    const next = !isDark
    setIsDark(next)
    localStorage.setItem('viblog-dark', String(next))
    document.documentElement.classList.toggle('dark', next)
  }

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
  })

  const onSubmit = async (data: LoginFormData) => {
    setLoading(true)
    try {
      const result = await authAPI.login(data)
      if (result.code === 0) {
        setAuth(result.data.token, result.data.user)
        toast.success('登录成功！')
        // 使用 window.location 强制刷新，确保 Zustand 从 localStorage 重新初始化
        window.location.href = '/admin'
        return
      } else {
        toast.error(result.msg || '登录失败')
      }
    } catch (error: any) {
      const msg = error.response?.data?.msg || '网络错误，请重试'
      toast.error(msg)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen
      bg-gradient-to-br from-gray-50 via-white to-gray-100
      dark:from-neutral-950 dark:via-neutral-950 dark:to-neutral-900
      flex items-center justify-center p-4">
      {/* 暗色模式切换按钮 */}
      <button
        onClick={toggleDark}
        className="fixed top-4 right-4 p-2.5 rounded-xl
                   bg-white/80 dark:bg-neutral-900/80 backdrop-blur-sm
                   border border-gray-200 dark:border-neutral-800
                   text-gray-500 dark:text-neutral-400
                   hover:text-gray-700 dark:hover:text-gray-200
                   hover:bg-white dark:hover:bg-neutral-800
                   transition-all shadow-sm"
        title={isDark ? '切换亮色模式' : '切换暗色模式'}
      >
        {isDark ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
      </button>

      <div className="w-full max-w-md">
        {/* 卡片 */}
        <div className="bg-white dark:bg-neutral-800 rounded-2xl shadow-xl p-8
                        border border-gray-200 dark:border-neutral-700">
          {/* Logo */}
          <div className="text-center mb-8">
            <div className="w-14 h-14
                            bg-gradient-to-br from-blue-500 to-blue-700
                            dark:from-blue-600 dark:to-blue-800
                            rounded-2xl mx-auto mb-4 flex items-center justify-center
                            shadow-lg">
              <Pen className="w-7 h-7 text-white" />
            </div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Viblog 管理后台</h1>
            <p className="text-sm text-gray-400 dark:text-gray-500 mt-1">请使用管理员账号登录</p>
          </div>

          {/* 登录表单 */}
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            {/* 用户名 */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-1.5">
                用户名
              </label>
              <input
                {...register('username')}
                type="text"
                placeholder="输入用户名"
                autoComplete="username"
                className={`w-full px-4 py-3 rounded-xl border text-sm transition-colors
                           text-gray-900 dark:text-gray-100
                           placeholder-gray-400 dark:placeholder-gray-500
                           focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400
                           focus:border-transparent
                           ${errors.username
                    ? 'border-red-400 dark:border-red-500 bg-red-50 dark:bg-red-900/30'
                    : 'border-gray-200 dark:border-neutral-600 bg-gray-50 dark:bg-neutral-700 hover:bg-white dark:hover:bg-neutral-600'
                  }`}
              />
              {errors.username && (
                <p className="mt-1 text-xs text-red-500">{errors.username.message}</p>
              )}
            </div>

            {/* 密码 */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-1.5">
                密码
              </label>
              <div className="relative">
                <input
                  {...register('password')}
                  type={showPassword ? 'text' : 'password'}
                  placeholder="输入密码"
                  autoComplete="current-password"
                  className={`w-full px-4 py-3 pr-12 rounded-xl border text-sm transition-colors
                             text-gray-900 dark:text-gray-100
                             placeholder-gray-400 dark:placeholder-gray-500
                             focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400
                             focus:border-transparent
                             ${errors.password
                    ? 'border-red-400 dark:border-red-500 bg-red-50 dark:bg-red-900/30'
                    : 'border-gray-200 dark:border-neutral-600 bg-gray-50 dark:bg-neutral-700 hover:bg-white dark:hover:bg-neutral-600'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1
                             text-gray-400 dark:text-gray-500
                             hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {errors.password && (
                <p className="mt-1 text-xs text-red-500">{errors.password.message}</p>
              )}
            </div>

            {/* 登录按钮 */}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 px-4
                         bg-blue-600 dark:bg-blue-500
                         text-white dark:text-white
                         font-semibold rounded-xl shadow-md
                         hover:bg-blue-700 dark:hover:bg-blue-600
                         hover:shadow-lg
                         disabled:opacity-60 disabled:cursor-not-allowed
                         transition-all duration-200 flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  登录中...
                </>
              ) : (
                '登录'
              )}
            </button>
          </form>

          {/* 提示 */}
          <div className="mt-6 text-center">
            <a
              href="/"
              className="text-sm text-gray-400 dark:text-gray-500
                         hover:text-neutral-700 dark:hover:text-gray-300 transition-colors"
            >
              ← 返回前台
            </a>
          </div>
        </div>
      </div>
    </div>
  )
}
