/**
 * 主题注册表 —— 所有主题都在此注册
 *
 * 类似 WordPress 的主题目录扫描机制。
 * 每个主题通过 lazy import 加载，避免首屏加载所有主题代码。
 */

import type { ThemeRegistryEntry } from './theme-types'

/**
 * 主题注册表
 * 添加新主题：在此添加一条记录，指向 themes/<id>/index.ts
 */
export const THEME_REGISTRY: ThemeRegistryEntry[] = [
  {
    meta: {
      id: 'standard',
      name: '标准主题',
      version: '1.0.0',
      description: '简洁优雅的默认主题。左侧文章列表，右侧侧边栏，适合个人博客和技术博客。',
      author: { name: 'Viblog Team', url: 'https://github.com/viblog' },
      screenshot: { src: '/themes/standard/screenshot.png', alt: '标准主题预览' },
      previewColor: '#2563eb',
      builtin: true,
      tags: ['blog', 'minimal', 'sidebar', 'responsive'],
      supports: {
        featuredImage: true,
        customLogo: true,
        sidebar: true,
        darkMode: true,
        customColors: false,
        comments: false,
      },
      options: [
        {
          key: 'postsPerRow',
          label: '每行文章数',
          type: 'select',
          default: '2',
          options: [
            { value: '1', label: '单列' },
            { value: '2', label: '双列' },
            { value: '3', label: '三列' },
          ],
        },
        {
          key: 'showExcerpt',
          label: '显示文章摘要',
          type: 'boolean',
          default: true,
        },
        {
          key: 'siteTitle',
          label: '站点标题',
          type: 'text',
          default: 'Viblog',
          description: '显示在导航栏的博客名称',
        },
        {
          key: 'siteDescription',
          label: '站点描述',
          type: 'text',
          default: '记录技术与生活',
        },
        {
          key: 'footerText',
          label: '页脚文字',
          type: 'text',
          default: '© 2026 Viblog · Powered by Go + Next.js',
        },
      ],
      widgetAreas: [
        { id: 'sidebar', name: '侧边栏', description: '文章列表右侧的侧边栏' },
        { id: 'footer', name: '页脚', description: '页脚区域' },
      ],
    },
    load: () =>
      import('@/themes/standard').then((m) => m.components),
  },
  {
    meta: {
      id: 'magazine',
      name: '杂志主题',
      version: '1.0.0',
      description:
        '杂志风格多栏布局。首页以大图卡片展示精选文章，辅以分类网格，适合内容丰富的媒体博客。',
      author: { name: 'Viblog Team' },
      screenshot: { src: '/themes/magazine/screenshot.png', alt: '杂志主题预览' },
      previewColor: '#dc2626',
      builtin: true,
      tags: ['magazine', 'grid', 'featured', 'media'],
      supports: {
        featuredImage: true,
        customLogo: true,
        gridHome: true,
        magazineLayout: true,
        wideLayout: true,
        darkMode: true,
        sidebar: false,
      },
      options: [
        {
          key: 'heroPostCount',
          label: '头条文章数',
          type: 'select',
          default: '1',
          options: [
            { value: '1', label: '1 篇大图头条' },
            { value: '2', label: '2 篇并排头条' },
          ],
        },
        {
          key: 'gridColumns',
          label: '文章网格列数',
          type: 'select',
          default: '3',
          options: [
            { value: '2', label: '2 列' },
            { value: '3', label: '3 列' },
            { value: '4', label: '4 列' },
          ],
        },
        {
          key: 'showCategory',
          label: '显示文章分类标签',
          type: 'boolean',
          default: true,
        },
        {
          key: 'accentColor',
          label: '强调色',
          type: 'color',
          default: '#dc2626',
          description: '用于导航栏高亮和按钮',
        },
        {
          key: 'siteTitle',
          label: '站点标题',
          type: 'text',
          default: 'Viblog',
        },
      ],
      widgetAreas: [
        { id: 'hero', name: '首页头条', description: '首页顶部大图区域' },
        { id: 'breaking', name: '滚动新闻条', description: '导航栏下方' },
      ],
    },
    load: () =>
      import('@/themes/magazine').then((m) => m.components),
  },
  {
    meta: {
      id: 'minimal',
      name: '极简主题',
      version: '1.0.0',
      description:
        '无侧边栏全宽排版，专注阅读体验。文章以大标题+摘要列表呈现，极简而优雅。',
      author: { name: 'Viblog Team' },
      screenshot: { src: '/themes/minimal/screenshot.png', alt: '极简主题预览' },
      previewColor: '#18181b',
      builtin: true,
      tags: ['minimal', 'clean', 'typography', 'fullwidth'],
      supports: {
        featuredImage: true,
        wideLayout: true,
        darkMode: true,
        sidebar: false,
        customColors: false,
      },
      options: [
        {
          key: 'fontStyle',
          label: '字体风格',
          type: 'select',
          default: 'serif',
          options: [
            { value: 'serif', label: '衬线体（文学感）' },
            { value: 'sans', label: '无衬线（现代感）' },
            { value: 'mono', label: '等宽体（代码感）' },
          ],
        },
        {
          key: 'showDate',
          label: '显示发布日期',
          type: 'boolean',
          default: true,
        },
        {
          key: 'siteTitle',
          label: '站点标题',
          type: 'text',
          default: 'Viblog',
        },
        {
          key: 'headerQuote',
          label: '头部引言',
          type: 'text',
          default: '文以载道，字里行间',
          description: '显示在 Logo 下方的一句话',
        },
      ],
      widgetAreas: [],
    },
    load: () =>
      import('@/themes/minimal').then((m) => m.components),
  },
]

/** 根据 ID 查找主题注册信息 */
export function getThemeEntry(id: string): ThemeRegistryEntry {
  return THEME_REGISTRY.find((t) => t.meta.id === id) ?? THEME_REGISTRY[0]
}

/** 获取所有主题元数据列表 */
export function getAllThemeMetas() {
  return THEME_REGISTRY.map((t) => t.meta)
}
