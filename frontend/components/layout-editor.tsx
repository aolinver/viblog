'use client'
/**
 * LayoutEditor — 后台布局编辑器
 * 以标签页形式编辑各区域（首页/文章/归档/页脚）的排版配置
 * 支持实时预览提示，保存后所有访客生效
 */
import { useState } from 'react'
import toast from 'react-hot-toast'
import { LayoutTemplate, Save, RotateCcw, Eye, Check } from 'lucide-react'
import { useLayoutConfig } from '@/lib/use-layout-config'
import type {
  LayoutArea,
  HomeLayoutConfig,
  PostLayoutConfig,
  ArchiveLayoutConfig,
  FooterLayoutConfig,
  ThemeMeta,
} from '@/lib/theme-types'

const AREA_TABS: { id: LayoutArea; label: string; desc: string }[] = [
  { id: 'home', label: '首页', desc: '控制首页文章列表和侧边栏' },
  { id: 'post', label: '文章', desc: '控制文章详情页布局' },
  { id: 'archive', label: '归档', desc: '控制归档页面的布局' },
  { id: 'footer', label: '页脚', desc: '控制页脚区域的显示内容' },
]

interface LayoutEditorProps {
  theme: ThemeMeta
}

// ─── 布尔开关 ──────────────────────────────────────────────
function BoolToggle({
  label,
  description,
  value,
  onChange,
}: {
  label: string
  description?: string
  value: boolean
  onChange: (v: boolean) => void
}) {
  return (
    <div className="flex items-start justify-between gap-4 py-3 border-b border-gray-100 dark:border-neutral-800 last:border-0">
      <div>
        <p className="text-sm font-medium text-gray-700 dark:text-gray-200">{label}</p>
        {description && <p className="text-xs text-gray-400 mt-0.5">{description}</p>}
      </div>
      <button
        onClick={() => onChange(!value)}
        className={`relative w-11 h-6 rounded-full transition-colors shrink-0 mt-0.5
          ${value ? 'bg-blue-600' : 'bg-gray-300 dark:bg-neutral-700'}`}
      >
        <span
          className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform
            ${value ? 'translate-x-5' : 'translate-x-0'}`}
        />
      </button>
    </div>
  )
}

// ─── 选择按钮组 ──────────────────────────────────────────────
function SelectGroup<T extends string>({
  label,
  description,
  value,
  options,
  onChange,
}: {
  label: string
  description?: string
  value: T
  options: { value: T; label: string }[]
  onChange: (v: T) => void
}) {
  return (
    <div className="py-3 border-b border-gray-100 dark:border-neutral-800 last:border-0">
      <p className="text-sm font-medium text-gray-700 dark:text-gray-200 mb-2">{label}</p>
      {description && <p className="text-xs text-gray-400 mb-2">{description}</p>}
      <div className="flex flex-wrap gap-2">
        {options.map((opt) => (
          <button
            key={opt.value}
            onClick={() => onChange(opt.value)}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors
              ${value === opt.value
                ? 'bg-blue-600 text-white border-blue-600'
                : 'bg-white dark:bg-neutral-800 text-gray-600 dark:text-gray-300 border-gray-200 dark:border-neutral-700 hover:border-blue-400 dark:hover:border-blue-600'
              }`}
          >
            {opt.label}
          </button>
        ))}
      </div>
    </div>
  )
}

// ─── 数字输入 ──────────────────────────────────────────────
function NumberInput({
  label,
  description,
  value,
  min,
  max,
  onChange,
}: {
  label: string
  description?: string
  value: number
  min?: number
  max?: number
  onChange: (v: number) => void
}) {
  return (
    <div className="py-3 border-b border-gray-100 dark:border-neutral-800 last:border-0">
      <p className="text-sm font-medium text-gray-700 dark:text-gray-200 mb-2">{label}</p>
      {description && <p className="text-xs text-gray-400 mb-2">{description}</p>}
      <div className="flex items-center gap-3">
        <button
          onClick={() => onChange(Math.max(min ?? 1, value - 1))}
          className="w-8 h-8 rounded-lg border border-gray-200 dark:border-neutral-700
                     text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-neutral-700
                     flex items-center justify-center text-sm font-bold transition-colors"
        >
          −
        </button>
        <span className="text-sm font-medium text-gray-800 dark:text-gray-200 min-w-[2rem] text-center">
          {value}
        </span>
        <button
          onClick={() => onChange(Math.min(max ?? 10, value + 1))}
          className="w-8 h-8 rounded-lg border border-gray-200 dark:border-neutral-700
                     text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-neutral-700
                     flex items-center justify-center text-sm font-bold transition-colors"
        >
          +
        </button>
      </div>
    </div>
  )
}

// ─── 首页编辑面板 ──────────────────────────────────────────
function HomePanel({
  config,
  onUpdate,
}: {
  config: HomeLayoutConfig
  onUpdate: (c: Partial<HomeLayoutConfig>) => void
}) {
  return (
    <div>
      <BoolToggle
        label="显示侧边栏"
        description="在文章列表旁显示侧边栏组件"
        value={config.showSidebar ?? true}
        onChange={(v) => onUpdate({ showSidebar: v })}
      />
      {config.showSidebar && (
        <SelectGroup
          label="侧边栏位置"
          value={config.sidebarPosition ?? 'right'}
          options={[
            { value: 'left', label: '左侧' },
            { value: 'right', label: '右侧' },
          ]}
          onChange={(v) => onUpdate({ sidebarPosition: v })}
        />
      )}
      <SelectGroup
        label="文章网格列数"
        description="文章卡片的列数（仅在非单列时生效）"
        value={config.postsPerRow ?? '2'}
        options={[
          { value: '1', label: '单列' },
          { value: '2', label: '双列' },
          { value: '3', label: '三列' },
        ]}
        onChange={(v) => onUpdate({ postsPerRow: v })}
      />
      <BoolToggle
        label="显示精选文章"
        description="在顶部以大卡片形式展示精选文章"
        value={config.showFeatured ?? true}
        onChange={(v) => onUpdate({ showFeatured: v })}
      />
      <BoolToggle
        label="显示标签云"
        description="在侧边栏显示标签云组件"
        value={config.showTagCloud ?? true}
        onChange={(v) => onUpdate({ showTagCloud: v })}
      />
    </div>
  )
}

// ─── 文章编辑面板 ──────────────────────────────────────────
function PostPanel({
  config,
  onUpdate,
}: {
  config: PostLayoutConfig
  onUpdate: (c: Partial<PostLayoutConfig>) => void
}) {
  return (
    <div>
      <BoolToggle
        label="显示侧边栏"
        value={config.showSidebar ?? false}
        onChange={(v) => onUpdate({ showSidebar: v })}
      />
      {config.showSidebar && (
        <SelectGroup
          label="侧边栏位置"
          value={config.sidebarPosition ?? 'right'}
          options={[
            { value: 'left', label: '左侧' },
            { value: 'right', label: '右侧' },
          ]}
          onChange={(v) => onUpdate({ sidebarPosition: v })}
        />
      )}
      <BoolToggle
        label="显示作者信息"
        description="在文章顶部显示作者头像和名称"
        value={config.showAuthor ?? true}
        onChange={(v) => onUpdate({ showAuthor: v })}
      />
      <BoolToggle
        label="显示标签"
        description="在文章顶部显示标签列表"
        value={config.showTags ?? true}
        onChange={(v) => onUpdate({ showTags: v })}
      />
      <BoolToggle
        label="显示相关文章"
        description="在文章底部推荐相关主题的文章"
        value={config.showRelatedPosts ?? false}
        onChange={(v) => onUpdate({ showRelatedPosts: v })}
      />
      {config.showRelatedPosts && (
        <NumberInput
          label="相关文章数量"
          value={config.relatedPostsCount ?? 4}
          min={1}
          max={12}
          onChange={(v) => onUpdate({ relatedPostsCount: v })}
        />
      )}
    </div>
  )
}

// ─── 归档编辑面板 ──────────────────────────────────────────
function ArchivePanel({
  config,
  onUpdate,
}: {
  config: ArchiveLayoutConfig
  onUpdate: (c: Partial<ArchiveLayoutConfig>) => void
}) {
  return (
    <div>
      <BoolToggle
        label="显示侧边栏"
        value={config.showSidebar ?? true}
        onChange={(v) => onUpdate({ showSidebar: v })}
      />
      {config.showSidebar && (
        <SelectGroup
          label="侧边栏位置"
          value={config.sidebarPosition ?? 'right'}
          options={[
            { value: 'left', label: '左侧' },
            { value: 'right', label: '右侧' },
          ]}
          onChange={(v) => onUpdate({ sidebarPosition: v })}
        />
      )}
      <SelectGroup
        label="文章网格列数"
        value={config.postsPerRow ?? '2'}
        options={[
          { value: '1', label: '单列' },
          { value: '2', label: '双列' },
          { value: '3', label: '三列' },
        ]}
        onChange={(v) => onUpdate({ postsPerRow: v })}
      />
    </div>
  )
}

// ─── 页脚编辑面板 ──────────────────────────────────────────
function FooterPanel({
  config,
  onUpdate,
}: {
  config: FooterLayoutConfig
  onUpdate: (c: Partial<FooterLayoutConfig>) => void
}) {
  return (
    <div>
      <SelectGroup
        label="页脚列数"
        description="页脚信息分栏显示的数量"
        value={config.columns ?? '3'}
        options={[
          { value: '1', label: '单列' },
          { value: '2', label: '双列' },
          { value: '3', label: '三列' },
          { value: '4', label: '四列' },
        ]}
        onChange={(v) => onUpdate({ columns: v })}
      />
      <BoolToggle
        label="显示版权信息"
        description="显示版权声明和站点名称"
        value={config.showCopyright ?? true}
        onChange={(v) => onUpdate({ showCopyright: v })}
      />
      <BoolToggle
        label="显示站点统计"
        description="显示文章总数、标签总数等信息"
        value={config.showStats ?? false}
        onChange={(v) => onUpdate({ showStats: v })}
      />
    </div>
  )
}

// ─── 主组件 ────────────────────────────────────────────────
export function LayoutEditor({ theme }: LayoutEditorProps) {
  const [activeArea, setActiveArea] = useState<LayoutArea>('home')
  const [saved, setSaved] = useState(false)

  const { config, isLoading, updateArea, save } = useLayoutConfig(theme.id)

  if (isLoading) {
    return (
      <div className="flex justify-center items-center py-12">
        <div className="w-5 h-5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  const handleUpdate = (area: LayoutArea, partial: Record<string, unknown>) => {
    updateArea(area, partial as Parameters<typeof updateArea>[1])
  }

  return (
    <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-gray-200 dark:border-neutral-800 overflow-hidden">
      {/* 面板标题 */}
      <div className="px-5 py-4 bg-gray-50 dark:bg-neutral-900 border-b border-gray-200 dark:border-neutral-800">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <LayoutTemplate className="w-4 h-4 text-blue-500" />
            <h3 className="font-bold text-sm text-gray-800 dark:text-gray-100">布局编辑器</h3>
          </div>
          <div className="flex items-center gap-2">
            <a
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400
                         hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
            >
              <Eye className="w-3.5 h-3.5" />
              预览前台
            </a>
            <button
              onClick={async () => {
                setSaved(true)
                try {
                  await save()
                  toast.success('布局已保存，访客刷新即可看到新排版')
                } catch {
                  toast.error('保存失败，请重试')
                }
                setTimeout(() => setSaved(false), 2000)
              }}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors
                ${saved
                  ? 'bg-green-100 dark:bg-green-900/20 text-green-700 dark:text-green-400'
                  : 'bg-blue-600 text-white hover:bg-blue-700'
                }`}
            >
              {saved ? <Check className="w-3.5 h-3.5" /> : <Save className="w-3.5 h-3.5" />}
              {saved ? '已保存' : '保存布局'}
            </button>
          </div>
        </div>
        <p className="text-xs text-gray-400 mt-1">
          修改后点击「保存布局」，所有访客刷新即可看到新的页面排版
        </p>
      </div>

      {/* 区域标签切换 */}
      <div className="flex border-b border-gray-200 dark:border-neutral-800 overflow-x-auto">
        {AREA_TABS.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveArea(tab.id)}
            className={`px-4 py-3 text-xs font-medium whitespace-nowrap border-b-2 transition-colors
              ${activeArea === tab.id
                ? 'border-blue-600 text-blue-600 dark:text-blue-400 bg-blue-50/50 dark:bg-blue-900/10'
                : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-50 dark:hover:bg-neutral-800'
              }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* 当前区域描述 */}
      <div className="px-5 py-2.5 bg-blue-50/50 dark:bg-blue-900/10 border-b border-blue-100/50 dark:border-blue-900/20">
        <p className="text-xs text-blue-600 dark:text-blue-400">
          {AREA_TABS.find((t) => t.id === activeArea)?.desc}
        </p>
      </div>

      {/* 配置项 */}
      <div className="p-5">
        {activeArea === 'home' && (
          <HomePanel
            config={(config.home as HomeLayoutConfig) ?? {}}
            onUpdate={(c) => handleUpdate('home', c)}
          />
        )}
        {activeArea === 'post' && (
          <PostPanel
            config={(config.post as PostLayoutConfig) ?? {}}
            onUpdate={(c) => handleUpdate('post', c)}
          />
        )}
        {activeArea === 'archive' && (
          <ArchivePanel
            config={(config.archive as ArchiveLayoutConfig) ?? {}}
            onUpdate={(c) => handleUpdate('archive', c)}
          />
        )}
        {activeArea === 'footer' && (
          <FooterPanel
            config={(config.footer as FooterLayoutConfig) ?? {}}
            onUpdate={(c) => handleUpdate('footer', c)}
          />
        )}
      </div>
    </div>
  )
}
