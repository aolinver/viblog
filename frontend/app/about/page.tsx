/**
 * /about 页面 —— 重定向到单页系统
 *
 * 旧的硬编码关于页已迁移至单页管理系统（/pages/about）。
 * 这里做 301 重定向保持兼容性。
 */
import { redirect } from 'next/navigation'

export default function AboutRedirect() {
  redirect('/pages/about')
}
