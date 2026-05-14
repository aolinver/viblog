/**
 * 全局状态管理 - 使用 Zustand
 */

import { create } from 'zustand'
import { User } from './api'

interface AuthState {
  token: string | null
  user: User | null
  isAuthenticated: boolean
  _hasHydrated: boolean
  setAuth: (token: string, user: User) => void
  clearAuth: () => void
  updateUser: (user: Partial<User>) => void
}

// localStorage keys — 必须与 api.ts 拦截器的 key 保持一致
const TOKEN_KEY = 'token'
const USER_KEY = 'viblog-auth-user'

/**
 * 认证状态 Store
 */
export const useAuthStore = create<AuthState>()((set, get) => ({
  token: null,
  user: null,
  isAuthenticated: false,
  _hasHydrated: false,

  // 登录成功后调用
  setAuth: (token: string, user: User) => {
    localStorage.setItem(TOKEN_KEY, token)
    localStorage.setItem(USER_KEY, JSON.stringify(user))
    set({ token, user, isAuthenticated: true })
  },

  // 登出
  clearAuth: () => {
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(USER_KEY)
    set({ token: null, user: null, isAuthenticated: false })
  },

  // 更新用户信息
  updateUser: (updates: Partial<User>) =>
    set((state) => {
      const newUser = state.user ? { ...state.user, ...updates } : null
      if (newUser) {
        localStorage.setItem(USER_KEY, JSON.stringify(newUser))
      }
      return { user: newUser }
    }),
}))

// 从 localStorage 读取认证数据
export function loadAuthFromStorage(): { token: string | null; user: User | null } {
  if (typeof window === 'undefined') {
    return { token: null, user: null }
  }
  try {
    const token = localStorage.getItem(TOKEN_KEY)
    const userStr = localStorage.getItem(USER_KEY)
    const user = userStr ? JSON.parse(userStr) : null
    return { token, user }
  } catch {
    return { token: null, user: null }
  }
}
