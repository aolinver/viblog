/**
 * API 客户端
 *
 * 学习要点：
 * - 封装 axios 实例，统一配置 baseURL / headers / 拦截器
 * - 请求拦截器：自动注入 JWT Token
 * - 响应拦截器：统一处理错误（401 跳转登录）
 * - 类型安全：所有接口都有 TypeScript 类型定义
 */

import axios, { AxiosError, AxiosResponse } from 'axios'

// ============================================================
// API 响应类型定义（与后端 response.Response 结构对应）
// ============================================================

/** 标准 API 响应结构 */
export interface ApiResponse<T = unknown> {
  code: number    // 0 表示成功
  msg: string     // 提示信息
  data: T         // 数据载荷
}

/** 分页元数据 */
export interface PageMeta {
  page: number
  page_size: number
  total: number
  total_pages: number
}

/** 分页数据 */
export interface PageData<T> {
  list: T[]
  meta: PageMeta
}

// ============================================================
// 数据类型定义（与后端 model 对应）
// ============================================================

export interface User {
  id: number
  username: string
  email: string
  nickname: string
  avatar: string
  bio: string
  role: 'admin' | 'editor' | 'guest'
  is_active: boolean
  created_at: string
}

export type PostStatus = 'draft' | 'published' | 'offline'

export interface Tag {
  id: number
  name: string
  slug: string
  description: string
  color: string
  post_count?: number
}

export interface Category {
  id: number
  name: string
  slug: string
  description: string
  parent_id?: number
}

export interface Post {
  id: number
  title: string
  slug: string
  excerpt: string
  content: string
  cover_image: string
  status: PostStatus
  author_id: number
  author?: User
  category?: Category
  tags?: Tag[]
  view_count: number
  comment_count: number
  is_featured: boolean
  published_at?: string
  created_at: string
  updated_at: string
}

export interface LoginRequest {
  username: string
  password: string
}

export interface RegisterRequest {
  username: string
  email: string
  password: string
  nickname?: string
}

export interface CreatePostRequest {
  title: string
  slug?: string
  excerpt?: string
  content: string
  cover_image?: string
  category_id?: number
  tag_ids?: number[]
  status?: 'draft' | 'published'
  is_featured?: boolean
}

export interface UpdatePostRequest extends Partial<CreatePostRequest> {}

// ============================================================
// Axios 实例配置
// ============================================================

/** 创建 axios 实例 */
const apiClient = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL,
  timeout: 30000, // 30 秒超时
  headers: {
    'Content-Type': 'application/json',
  },
})

// ============================================================
// 请求拦截器：自动注入 JWT Token
// ============================================================
apiClient.interceptors.request.use(
  (config) => {
    // 从 localStorage 获取 Token（浏览器端）
    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('token')
      if (token) {
        // 格式：Authorization: Bearer <token>
        config.headers.Authorization = `Bearer ${token}`
      }
    }
    return config
  },
  (error) => Promise.reject(error)
)

// ============================================================
// 响应拦截器：统一错误处理
// ============================================================
apiClient.interceptors.response.use(
  // 成功响应直接返回
  (response: AxiosResponse<ApiResponse>) => response,
  // 错误响应处理
  (error: AxiosError<ApiResponse>) => {
    if (error.response?.status === 401) {
      // Token 过期或无效，清除所有本地存储（包括 zustand persist 的 key）并跳转登录页
      if (typeof window !== 'undefined') {
        localStorage.removeItem('token')
        localStorage.removeItem('user')
        // 清除 zustand persist 存储（key = 'viblog-auth'），确保 isAuthenticated 也被清除
        localStorage.removeItem('viblog-auth')
        // 避免在登录页再跳转，避免无限循环
        if (!window.location.pathname.startsWith('/admin/login')) {
          window.location.href = '/admin/login'
        }
      }
    }
    return Promise.reject(error)
  }
)

// ============================================================
// API 方法封装
// 学习：每个模块的 API 方法聚合在一起，职责清晰
// ============================================================

/** 认证相关 API */
export const authAPI = {
  /** 登录 */
  login: async (data: LoginRequest) => {
    const res = await apiClient.post<ApiResponse<{ token: string; user: User }>>('/api/auth/login', data)
    return res.data
  },

  /** 注册 */
  register: async (data: RegisterRequest) => {
    const res = await apiClient.post<ApiResponse<User>>('/api/auth/register', data)
    return res.data
  },

  /** 获取当前用户信息 */
  getMe: async () => {
    const res = await apiClient.get<ApiResponse<User>>('/api/user/me')
    return res.data
  },
}

/** 文章相关 API */
export const postAPI = {
  /** 获取文章列表（前台） */
  list: async (params?: {
    page?: number
    page_size?: number
    tag_id?: number
    category_id?: number
    keyword?: string
    status?: PostStatus
  }) => {
    const res = await apiClient.get<ApiResponse<PageData<Post>>>('/api/public/posts', { params })
    return res.data
  },

  /** 获取后台文章列表（包含草稿） */
  adminList: async (params?: {
    page?: number
    page_size?: number
    status?: PostStatus
    keyword?: string
  }) => {
    const res = await apiClient.get<ApiResponse<PageData<Post>>>('/api/admin/posts', { params })
    return res.data
  },

  /** 按 ID 获取文章 */
  getById: async (id: number) => {
    const res = await apiClient.get<ApiResponse<Post>>(`/api/public/posts/${id}`)
    return res.data
  },

  /** 按 slug 获取文章（伪静态） */
  getBySlug: async (slug: string) => {
    const res = await apiClient.get<ApiResponse<Post>>(`/api/public/posts/slug/${slug}`)
    return res.data
  },

  /** 创建文章 */
  create: async (data: CreatePostRequest) => {
    const res = await apiClient.post<ApiResponse<Post>>('/api/posts', data)
    return res.data
  },

  /** 更新文章 */
  update: async (id: number, data: UpdatePostRequest) => {
    const res = await apiClient.put<ApiResponse<Post>>(`/api/posts/${id}`, data)
    return res.data
  },

  /** 删除文章 */
  delete: async (id: number) => {
    const res = await apiClient.delete<ApiResponse<null>>(`/api/posts/${id}`)
    return res.data
  },

  /** 发布文章 */
  publish: async (id: number) => {
    const res = await apiClient.post<ApiResponse<null>>(`/api/posts/${id}/publish`)
    return res.data
  },

  /** 下架文章 */
  unpublish: async (id: number) => {
    const res = await apiClient.post<ApiResponse<null>>(`/api/posts/${id}/unpublish`)
    return res.data
  },
}

/** 标签相关 API */
export const tagAPI = {
  /** 获取所有标签 */
  list: async () => {
    const res = await apiClient.get<ApiResponse<Tag[]>>('/api/public/tags')
    return res.data
  },

  /** 创建标签（管理员） */
  create: async (data: Partial<Tag>) => {
    const res = await apiClient.post<ApiResponse<Tag>>('/api/admin/tags', data)
    return res.data
  },

  /** 更新标签 */
  update: async (id: number, data: Partial<Tag>) => {
    const res = await apiClient.put<ApiResponse<Tag>>(`/api/admin/tags/${id}`, data)
    return res.data
  },

  /** 删除标签 */
  delete: async (id: number) => {
    const res = await apiClient.delete<ApiResponse<null>>(`/api/admin/tags/${id}`)
    return res.data
  },
}

/** 系统设置 API */
export const settingAPI = {
  /** 获取所有设置 */
  getAll: async () => {
    const res = await apiClient.get<ApiResponse<Record<string, string>>>('/api/public/settings')
    return res.data
  },

  /** 批量更新设置（管理员） */
  batchUpdate: async (settings: Record<string, string>) => {
    const res = await apiClient.put<ApiResponse<null>>('/api/admin/settings/batch', settings)
    return res.data
  },
}

// ============================================================
// 单页 API
// ============================================================

export interface Page {
  id: number
  title: string
  slug: string
  content: string
  excerpt: string
  cover_image: string
  status: 'draft' | 'published'
  template: string
  show_in_nav: boolean
  sort: number
  author_id: number
  author?: User
  created_at: string
  updated_at: string
}

export interface CreatePageRequest {
  title: string
  slug: string
  content?: string
  excerpt?: string
  cover_image?: string
  status?: 'draft' | 'published'
  sort?: number
  show_in_nav?: boolean
  template?: string
}

export interface UpdatePageRequest extends Partial<CreatePageRequest> {}

export const pageAPI = {
  /** 获取所有单页（管理员） */
  adminList: async () => {
    const res = await apiClient.get<ApiResponse<Page[]>>('/api/admin/pages')
    return res.data
  },

  /** 按 ID 获取单页（管理员） */
  adminGetById: async (id: number) => {
    const res = await apiClient.get<ApiResponse<Page>>(`/api/admin/pages/${id}`)
    return res.data
  },

  /** 获取已发布单页列表（公开） */
  list: async () => {
    const res = await apiClient.get<ApiResponse<Page[]>>('/api/public/pages')
    return res.data
  },

  /** 按 slug 获取单页（公开） */
  getBySlug: async (slug: string) => {
    const res = await apiClient.get<ApiResponse<Page>>(`/api/public/pages/${slug}`)
    return res.data
  },

  /** 创建单页 */
  create: async (data: CreatePageRequest) => {
    const res = await apiClient.post<ApiResponse<Page>>('/api/admin/pages', data)
    return res.data
  },

  /** 更新单页 */
  update: async (id: number, data: UpdatePageRequest) => {
    const res = await apiClient.put<ApiResponse<Page>>(`/api/admin/pages/${id}`, data)
    return res.data
  },

  /** 删除单页 */
  delete: async (id: number) => {
    const res = await apiClient.delete<ApiResponse<null>>(`/api/admin/pages/${id}`)
    return res.data
  },
}

// ============================================================
// 插件 API
// ============================================================

export interface Plugin {
  name: string
  display_name: string
  version: string
  description: string
  author: string
  is_active: boolean
}

export const pluginAPI = {
  /** 获取所有插件 */
  list: async () => {
    const res = await apiClient.get<ApiResponse<Plugin[]>>('/api/admin/plugins')
    return res.data
  },

  /** 激活插件 */
  activate: async (name: string) => {
    const res = await apiClient.post<ApiResponse<null>>(`/api/admin/plugins/${name}/activate`)
    return res.data
  },

  /** 停用插件 */
  deactivate: async (name: string) => {
    const res = await apiClient.post<ApiResponse<null>>(`/api/admin/plugins/${name}/deactivate`)
    return res.data
  },
}

export default apiClient
