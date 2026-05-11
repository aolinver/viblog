/**
 * WordPress 式主题系统 —— 类型定义
 *
 * 架构概述：
 * - 每个主题是 themes/<id>/ 下的独立目录，包含自己的布局组件
 * - 主题通过 theme.config.ts 声明元数据、支持的功能区（Widget Areas）和自定义选项
 * - ThemeRegistry 管理所有已注册主题，ThemeLoader 动态加载当前激活主题的布局
 * - 前台页面不直接写死布局，而是通过 <ThemeLayout> 委托给当前主题渲染
 */

import type { Post, Tag } from '@/lib/api'

// ─────────────────────────────────────────────────────────
// 主题元数据（theme.config.ts 导出的 ThemeMeta）
// ─────────────────────────────────────────────────────────

export interface ThemeScreenshot {
  /** 截图图片路径（相对 public/themes/<id>/）或外部 URL */
  src: string
  alt?: string
}

export interface ThemeAuthor {
  name: string
  url?: string
}

/** 主题支持的功能特性 */
export interface ThemeSupports {
  /** 支持文章特色图（封面图） */
  featuredImage?: boolean
  /** 支持自定义 Logo */
  customLogo?: boolean
  /** 支持自定义头图 */
  headerImage?: boolean
  /** 支持评论 */
  comments?: boolean
  /** 支持全宽页面模板 */
  wideLayout?: boolean
  /** 支持边栏 */
  sidebar?: boolean
  /** 支持多栏网格首页 */
  gridHome?: boolean
  /** 支持杂志布局 */
  magazineLayout?: boolean
  /** 支持自定义颜色 */
  customColors?: boolean
  /** 支持暗色模式 */
  darkMode?: boolean
}

/** 主题可自定义的选项字段定义 */
export type ThemeOptionType = 'text' | 'color' | 'select' | 'boolean' | 'number'

export interface ThemeOptionDef {
  key: string
  label: string
  type: ThemeOptionType
  default: string | boolean | number
  /** select 类型的可选项 */
  options?: Array<{ value: string; label: string }>
  description?: string
}

/** Widget Area（小工具区域，类似 WordPress 的 register_sidebar） */
export interface WidgetArea {
  id: string
  name: string
  description?: string
}

/** 主题元数据（与 WordPress style.css 头部注释对应） */
export interface ThemeMeta {
  /** 主题唯一 ID（英文小写，对应目录名） */
  id: string
  /** 主题显示名称 */
  name: string
  /** 版本号 */
  version: string
  /** 描述 */
  description: string
  /** 作者信息 */
  author: ThemeAuthor
  /** 预览截图 */
  screenshot?: ThemeScreenshot
  /** 预览主色（用于列表色块） */
  previewColor: string
  /** 是否内置（内置主题不可卸载） */
  builtin: boolean
  /** 标签（如 blog, magazine, minimal, portfolio） */
  tags?: string[]
  /** 支持的功能 */
  supports: ThemeSupports
  /** 自定义选项定义 */
  options?: ThemeOptionDef[]
  /** 注册的小工具区域 */
  widgetAreas?: WidgetArea[]
}

// ─────────────────────────────────────────────────────────
// 主题布局组件接口（每个主题必须实现这些组件）
// ─────────────────────────────────────────────────────────

/** 首页数据 */
export interface HomePageData {
  posts: Post[]
  total: number
  tags: Tag[]
}

/** 文章详情数据 */
export interface PostPageData {
  post: Post
}

/** 归档页数据 */
export interface ArchivePageData {
  posts: Post[]
  total: number
  currentPage: number
  totalPages: number
  /** 侧边栏标签云（可选） */
  tags?: Tag[]
}

/** 标签页数据 */
export interface TagsPageData {
  tags: Tag[]
}

/** 单页（Page）数据 */
export interface PagePageData {
  page: {
    id: number
    title: string
    slug: string
    content: string
    excerpt: string
    cover_image: string
    status: string
    template: string
    show_in_nav: boolean
    sort: number
    author_id: number
    author?: {
      id: number
      username: string
      nickname: string
      avatar: string
    }
    created_at: string
    updated_at: string
  }
}

/** 每个主题导出的布局组件集合（类似 WP 的模板层级） */
export interface ThemeComponents {
  /** 首页布局（index.tsx / home.tsx） */
  HomeLayout: React.ComponentType<HomePageData>
  /** 文章详情布局（single.tsx） */
  PostLayout: React.ComponentType<PostPageData>
  /** 归档页布局（archive.tsx） */
  ArchiveLayout: React.ComponentType<ArchivePageData>
  /** 标签列表页布局（tags.tsx） */
  TagsLayout: React.ComponentType<TagsPageData>
  /** 单页布局（page.tsx），用于关于、联系等页面 */
  PageLayout: React.ComponentType<PagePageData>
  /** 页头（header.tsx），可选，不提供则不渲染 */
  Header?: React.ComponentType<{ title?: string; description?: string }>
  /** 页脚（footer.tsx），可选 */
  Footer?: React.ComponentType
}

// ─────────────────────────────────────────────────────────
// 主题注册表条目
// ─────────────────────────────────────────────────────────

export interface ThemeRegistryEntry {
  meta: ThemeMeta
  /** 懒加载组件集合 */
  load: () => Promise<ThemeComponents>
}

// ─────────────────────────────────────────────────────────
// 主题选项存储（每个主题的用户自定义配置）
// ─────────────────────────────────────────────────────────

export type ThemeOptions = Record<string, string | boolean | number>

export interface ThemeState {
  /** 当前激活的主题 ID */
  activeThemeId: string
  /** 是否暗色模式 */
  isDark: boolean
  /** 各主题的选项配置 key: themeId */
  themeOptions: Record<string, ThemeOptions>
}

// ─────────────────────────────────────────────────────────
// localStorage keys
// ─────────────────────────────────────────────────────────
export const ACTIVE_THEME_KEY = 'viblog-theme'
export const DARK_MODE_KEY = 'viblog-dark-mode'
export const THEME_OPTIONS_KEY = 'viblog-theme-options'

// ─────────────────────────────────────────────────────────
// 布局配置类型（主题各区域排版）
// ─────────────────────────────────────────────────────────

/** 区域枚举 */
export type LayoutArea = 'home' | 'post' | 'archive' | 'footer'

/** 首页布局配置 */
export interface HomeLayoutConfig {
  showSidebar?: boolean
  sidebarPosition?: 'left' | 'right'
  postsPerRow?: '1' | '2' | '3'
  showFeatured?: boolean
  showTagCloud?: boolean
}

/** 文章详情页布局配置 */
export interface PostLayoutConfig {
  showSidebar?: boolean
  sidebarPosition?: 'left' | 'right'
  showAuthor?: boolean
  showTags?: boolean
  showRelatedPosts?: boolean
  relatedPostsCount?: number
}

/** 归档页布局配置 */
export interface ArchiveLayoutConfig {
  showSidebar?: boolean
  sidebarPosition?: 'left' | 'right'
  postsPerRow?: '1' | '2' | '3'
}

/** 页脚布局配置 */
export interface FooterLayoutConfig {
  columns?: '1' | '2' | '3' | '4'
  showCopyright?: boolean
  showStats?: boolean
}

/** 各区域完整布局配置 */
export interface LayoutConfigMap {
  home?: HomeLayoutConfig
  post?: PostLayoutConfig
  archive?: ArchiveLayoutConfig
  footer?: FooterLayoutConfig
}

/** 默认配置 */
export const DEFAULT_LAYOUT_CONFIG: LayoutConfigMap = {
  home: { showSidebar: true, sidebarPosition: 'right', postsPerRow: '2', showFeatured: true, showTagCloud: true },
  post: { showSidebar: false, showAuthor: true, showTags: true, showRelatedPosts: false, relatedPostsCount: 4 },
  archive: { showSidebar: true, sidebarPosition: 'right', postsPerRow: '2' },
  footer: { columns: '3', showCopyright: true, showStats: false },
}
