/**
 * 全局状态管理 - 使用 Zustand
 *
 * 学习要点：
 * - Zustand 是轻量级状态管理库，比 Redux 简单很多
 * - 使用 persist 中间件将状态持久化到 localStorage
 * - 状态包含：用户信息、Token
 */

import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import { User } from './api'

interface AuthState {
  token: string | null
  user: User | null
  isAuthenticated: boolean
  _hasHydrated: boolean  // 新增：标记 hydration 是否完成
  setAuth: (token: string, user: User) => void
  clearAuth: () => void
  updateUser: (user: Partial<User>) => void
  setHasHydrated: (state: boolean) => void  // 新增：设置 hydration 状态
}

/**
 * 认证状态 Store
 * persist 中间件会自动将状态保存到 localStorage
 */
export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      token: null,
      user: null,
      isAuthenticated: false,
      _hasHydrated: false,

      // 登录成功后调用：保存 Token 和用户信息
      setAuth: (token: string, user: User) => {
        // 同时更新 localStorage（供 axios 拦截器使用）
        localStorage.setItem('token', token)
        set({ token, user, isAuthenticated: true })
      },

      // 登出：清除所有认证信息
      clearAuth: () => {
        localStorage.removeItem('token')
        set({ token: null, user: null, isAuthenticated: false })
      },

      // 更新用户信息（不改变 Token）
      updateUser: (updates: Partial<User>) =>
        set((state) => ({
          user: state.user ? { ...state.user, ...updates } : null,
        })),

      // 设置 hydration 状态
      setHasHydrated: (state: boolean) => set({ _hasHydrated: state }),
    }),
    {
      name: 'viblog-auth',          // localStorage key
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({     // 只持久化这些字段
        token: state.token,
        user: state.user,
        isAuthenticated: state.isAuthenticated,
      }),
      onRehydrateStorage: () => (state) => {
        // hydration 完成后设置标记
        // 注意：必须用 useAuthStore.setState，因为 onRehydrateStorage 回调收到的
        // state 是 partialize 后的局部对象，不包含 setHasHydrated 方法
        // 用 setTimeout 确保 store 完全初始化后再设置
        setTimeout(() => {
          useAuthStore.setState({ _hasHydrated: true })
        }, 0)
      },
    }
  )
)
