/**
 * Standard 主题 —— 导出入口
 * 将所有布局组件聚合为 ThemeComponents 对象
 */
import type { ThemeComponents } from '@/lib/theme-types'
import { HomeLayout } from './HomeLayout'
import { PostLayout } from './PostLayout'
import { ArchiveLayout } from './ArchiveLayout'
import { TagsLayout } from './TagsLayout'
import { PageLayout } from './PageLayout'
import { Header } from './Header'
import { Footer } from './Footer'

export const components: ThemeComponents = {
  HomeLayout,
  PostLayout,
  ArchiveLayout,
  TagsLayout,
  PageLayout,
  Header,
  Footer,
}
