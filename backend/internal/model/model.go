// Package model 定义所有数据库模型（数据表对应结构体）
//
// 学习要点：
//   - GORM 通过结构体字段的 tag 定义表结构
//   - gorm.Model 内嵌提供 ID/CreatedAt/UpdatedAt/DeletedAt 字段
//   - json tag 控制 JSON 序列化时字段名（API 返回给前端的格式）
//   - 软删除：使用 gorm.DeletedAt 字段，删除时只标记而不真正删除
package model

import (
	"time"

	"gorm.io/gorm"
)

// ============================================================
// 基础模型（所有模型的基类）
// ============================================================

// BaseModel 提供公共字段：ID、创建时间、更新时间、软删除
// 学习：内嵌此结构体可避免每个模型重复定义这些字段
type BaseModel struct {
	ID        uint           `gorm:"primarykey" json:"id"`
	CreatedAt time.Time      `json:"created_at"`
	UpdatedAt time.Time      `json:"updated_at"`
	DeletedAt gorm.DeletedAt `gorm:"index" json:"-"` // json:"-" 不暴露给前端
}

// ============================================================
// 用户模型
// ============================================================

// UserRole 用户角色枚举
type UserRole string

const (
	RoleAdmin  UserRole = "admin"  // 管理员
	RoleEditor UserRole = "editor" // 编辑
	RoleGuest  UserRole = "guest"  // 访客（只读）
)

// User 用户表模型
// 对应数据库表：users
type User struct {
	BaseModel
	Username  string   `gorm:"uniqueIndex;size:50;not null" json:"username"` // 用户名（唯一）
	Email     string   `gorm:"uniqueIndex;size:100;not null" json:"email"`  // 邮箱（唯一）
	Password  string   `gorm:"size:255;not null" json:"-"`                  // 密码（哈希后存储，不输出）
	Nickname  string   `gorm:"size:50" json:"nickname"`                     // 昵称
	Avatar    string   `gorm:"size:500" json:"avatar"`                      // 头像 URL
	Bio       string   `gorm:"size:500" json:"bio"`                         // 个人简介
	Role      UserRole `gorm:"size:20;default:'editor'" json:"role"`        // 角色
	IsActive  bool     `gorm:"default:true" json:"is_active"`               // 是否启用
	LastLogin *time.Time `json:"last_login"`                                // 最后登录时间
}

// TableName 指定表名（默认会加 s 变复数，这里手动指定）
func (User) TableName() string { return "users" }

// ============================================================
// 文章模型
// ============================================================

// PostStatus 文章状态枚举
type PostStatus string

const (
	PostStatusDraft     PostStatus = "draft"     // 草稿
	PostStatusPublished PostStatus = "published" // 已发布
	PostStatusOffline   PostStatus = "offline"   // 已下架
)

// Post 文章表模型
// 对应数据库表：posts
type Post struct {
	BaseModel
	Title       string     `gorm:"size:255;not null;index" json:"title"`        // 文章标题
	Slug        string     `gorm:"uniqueIndex;size:255;not null" json:"slug"`   // 伪静态URL（唯一标识符）
	Excerpt     string     `gorm:"size:500" json:"excerpt"`                    // 摘要
	Content     string     `gorm:"type:longtext" json:"content"`               // 正文（Markdown 格式）
	CoverImage  string     `gorm:"size:500" json:"cover_image"`                // 封面图 URL
	Status      PostStatus `gorm:"size:20;default:'draft';index" json:"status"` // 状态
	AuthorID    uint       `gorm:"not null;index" json:"author_id"`            // 作者 ID（外键）
	CategoryID  *uint      `gorm:"index" json:"category_id"`                   // 分类 ID（可选）
	ViewCount   int64      `gorm:"default:0" json:"view_count"`                // 阅读量
	CommentCount int64     `gorm:"default:0" json:"comment_count"`             // 评论数
	IsFeatured  bool       `gorm:"default:false" json:"is_featured"`           // 是否精选
	PublishedAt *time.Time `json:"published_at"`                               // 发布时间

	// 关联（GORM 会自动加载，需要 Preload）
	Author   *User      `gorm:"foreignKey:AuthorID" json:"author,omitempty"`
	Category *Category  `gorm:"foreignKey:CategoryID" json:"category,omitempty"`
	Tags     []Tag      `gorm:"many2many:post_tags;" json:"tags,omitempty"` // 多对多关联
}

func (Post) TableName() string { return "posts" }

// ============================================================
// 标签模型
// ============================================================

// Tag 标签表模型
// 对应数据库表：tags
type Tag struct {
	BaseModel
	Name        string `gorm:"uniqueIndex;size:50;not null" json:"name"`  // 标签名（唯一）
	Slug        string `gorm:"uniqueIndex;size:50;not null" json:"slug"`  // URL 友好名称
	Description string `gorm:"size:200" json:"description"`               // 描述
	Color       string `gorm:"size:20;default:'#3B82F6'" json:"color"`    // 颜色（十六进制）
	PostCount   int    `gorm:"-" json:"post_count,omitempty"`             // 文章数（不存储，计算得出）
}

func (Tag) TableName() string { return "tags" }

// PostTag 文章-标签 多对多关联表
// GORM 的 many2many 会自动创建此表，但也可以自定义
type PostTag struct {
	PostID uint `gorm:"primaryKey"`
	TagID  uint `gorm:"primaryKey"`
}

func (PostTag) TableName() string { return "post_tags" }

// ============================================================
// 分类模型
// ============================================================

// Category 分类表（支持树形结构）
type Category struct {
	BaseModel
	Name        string  `gorm:"size:50;not null" json:"name"`
	Slug        string  `gorm:"uniqueIndex;size:50;not null" json:"slug"`
	Description string  `gorm:"size:200" json:"description"`
	ParentID    *uint   `gorm:"index" json:"parent_id"`  // 父分类 ID（nil 表示顶级）
	Sort        int     `gorm:"default:0" json:"sort"`   // 排序权重
	Children    []Category `gorm:"foreignKey:ParentID" json:"children,omitempty"` // 子分类
}

func (Category) TableName() string { return "categories" }

// ============================================================
// 评论模型
// ============================================================

// Comment 评论表
type Comment struct {
	BaseModel
	PostID    uint   `gorm:"not null;index" json:"post_id"`
	ParentID  *uint  `gorm:"index" json:"parent_id"`    // 父评论（回复功能）
	AuthorName  string `gorm:"size:50;not null" json:"author_name"`
	AuthorEmail string `gorm:"size:100" json:"author_email"`
	Content   string `gorm:"type:text;not null" json:"content"`
	IsApproved bool  `gorm:"default:false" json:"is_approved"` // 是否审核通过
	IPAddress string `gorm:"size:50" json:"ip_address"`
	Replies   []Comment `gorm:"foreignKey:ParentID" json:"replies,omitempty"`
}

func (Comment) TableName() string { return "comments" }

// ============================================================
// 系统设置模型
// ============================================================

// Setting 系统设置（key-value 格式存储）
// 优点：新增设置项不需要修改表结构
type Setting struct {
	Key         string `gorm:"primaryKey;size:100" json:"key"`
	Value       string `gorm:"type:text" json:"value"`
	Description string `gorm:"size:200" json:"description"`
	Group       string `gorm:"size:50;index;default:'general'" json:"group"` // 设置分组
	CreatedAt   time.Time `json:"created_at"`
	UpdatedAt   time.Time `json:"updated_at"`
}

func (Setting) TableName() string { return "settings" }

// ============================================================
// 插件模型
// ============================================================

// PluginStatus 插件状态
type PluginStatus string

const (
	PluginStatusActive   PluginStatus = "active"   // 已激活
	PluginStatusInactive PluginStatus = "inactive" // 未激活
)

// Plugin 插件注册表（记录已安装的插件信息）
type Plugin struct {
	BaseModel
	Name        string       `gorm:"uniqueIndex;size:100;not null" json:"name"`  // 插件唯一标识
	DisplayName string       `gorm:"size:100" json:"display_name"`               // 展示名称
	Version     string       `gorm:"size:20" json:"version"`                     // 版本号
	Description string       `gorm:"size:500" json:"description"`                // 描述
	Author      string       `gorm:"size:100" json:"author"`                     // 作者
	Status      PluginStatus `gorm:"size:20;default:'inactive'" json:"status"`   // 状态
	Config      string       `gorm:"type:text" json:"config"`                    // 插件配置（JSON 字符串）
	EntryFile   string       `gorm:"size:255" json:"entry_file"`                 // 入口文件路径
}

func (Plugin) TableName() string { return "plugins" }

// ============================================================
// 媒体文件模型
// ============================================================

// Media 上传的媒体文件记录
type Media struct {
	BaseModel
	FileName    string `gorm:"size:255;not null" json:"file_name"`  // 原始文件名
	StoredName  string `gorm:"size:255;not null" json:"stored_name"` // 存储文件名（UUID+扩展名）
	FilePath    string `gorm:"size:500;not null" json:"file_path"`   // 存储路径
	FileURL     string `gorm:"size:500" json:"file_url"`             // 访问 URL
	MimeType    string `gorm:"size:100" json:"mime_type"`            // MIME 类型
	FileSize    int64  `gorm:"not null" json:"file_size"`            // 文件大小（字节）
	UploaderID  uint   `gorm:"index" json:"uploader_id"`             // 上传者 ID
	Alt         string `gorm:"size:255" json:"alt"`                  // 图片 alt 属性
}

func (Media) TableName() string { return "media" }

// ============================================================
// 单页模型（WordPress 中的 Page）
// ============================================================

// PageStatus 单页状态枚举
type PageStatus string

const (
	PageStatusDraft     PageStatus = "draft"     // 草稿
	PageStatusPublished PageStatus = "published" // 已发布
)

// Page 单页表模型（关于我、联系方式等静态页面）
// 对应数据库表：pages
type Page struct {
	BaseModel
	Title      string     `gorm:"size:255;not null" json:"title"`              // 页面标题
	Slug       string     `gorm:"uniqueIndex;size:255;not null" json:"slug"`   // URL slug（唯一）
	Content    string     `gorm:"type:longtext" json:"content"`               // 正文（Markdown）
	Excerpt    string     `gorm:"size:500" json:"excerpt"`                    // 简短描述
	CoverImage string     `gorm:"size:500" json:"cover_image"`                // 封面图 URL
	Status     PageStatus `gorm:"size:20;default:'draft';index" json:"status"` // 状态
	AuthorID   uint       `gorm:"not null;index" json:"author_id"`            // 作者 ID
	Sort       int        `gorm:"default:0" json:"sort"`                      // 排序权重（导航菜单顺序）
	ShowInNav  bool       `gorm:"default:false" json:"show_in_nav"`           // 是否显示在导航栏
	Template   string     `gorm:"size:50;default:'default'" json:"template"`  // 页面模板（default/full-width/contact）

	Author *User `gorm:"foreignKey:AuthorID" json:"author,omitempty"`
}

func (Page) TableName() string { return "pages" }

// ============================================================
// 布局配置模型（主题各区域排版设置）
// ============================================================

// LayoutConfig 主题各区域的排版配置
// theme_id + area 构成唯一键
// config 以 JSON 存储各区域的详细布局参数
type LayoutConfig struct {
	BaseModel
	ThemeID string `gorm:"size:50;not null;index:idx_theme_area,unique" json:"theme_id"` // 主题 ID
	Area    string `gorm:"size:30;not null;index:idx_theme_area,unique" json:"area"`    // 区域：home | post | archive | footer
	Config  string `gorm:"type:text" json:"config"`                                        // JSON 配置内容
}

func (LayoutConfig) TableName() string { return "layout_configs" }

// LayoutArea 区域枚举
const (
	LayoutAreaHome     = "home"     // 首页
	LayoutAreaPost     = "post"     // 文章详情
	LayoutAreaArchive  = "archive"  // 归档页
	LayoutAreaFooter   = "footer"   // 页脚
)

// ============================================================
// 访问日志模型
// ============================================================

// VisitLog 文章访问日志（用于统计）
type VisitLog struct {
	ID         uint      `gorm:"primarykey" json:"id"`
	PostID     uint      `gorm:"index" json:"post_id"`
	IPAddress  string    `gorm:"size:50" json:"ip_address"`
	UserAgent  string    `gorm:"size:500" json:"user_agent"`
	Referer    string    `gorm:"size:500" json:"referer"`
	CreatedAt  time.Time `gorm:"index" json:"created_at"`
}

func (VisitLog) TableName() string { return "visit_logs" }
