// Package repository 数据访问层 - 用户操作
//
// 学习要点：
//   - Repository 层只负责数据库 CRUD，不含业务逻辑
//   - 使用接口定义，便于单元测试时 Mock
//   - GORM 查询链：DB.Where().Order().Limit().Offset().Find()
package repository

import (
	"viblog/internal/model"

	"gorm.io/gorm"
)

// UserRepository 用户数据访问接口
type UserRepository interface {
	Create(user *model.User) error
	FindByID(id uint) (*model.User, error)
	FindByUsername(username string) (*model.User, error)
	FindByEmail(email string) (*model.User, error)
	Update(user *model.User) error
	List(page, pageSize int) ([]model.User, int64, error)
	Delete(id uint) error
}

// userRepository 接口实现
type userRepository struct {
	db *gorm.DB
}

// NewUserRepository 创建用户仓储实例
func NewUserRepository(db *gorm.DB) UserRepository {
	return &userRepository{db: db}
}

func (r *userRepository) Create(user *model.User) error {
	return r.db.Create(user).Error
}

func (r *userRepository) FindByID(id uint) (*model.User, error) {
	var user model.User
	err := r.db.First(&user, id).Error
	if err != nil {
		return nil, err
	}
	return &user, nil
}

func (r *userRepository) FindByUsername(username string) (*model.User, error) {
	var user model.User
	err := r.db.Where("username = ?", username).First(&user).Error
	if err != nil {
		return nil, err
	}
	return &user, nil
}

func (r *userRepository) FindByEmail(email string) (*model.User, error) {
	var user model.User
	err := r.db.Where("email = ?", email).First(&user).Error
	if err != nil {
		return nil, err
	}
	return &user, nil
}

func (r *userRepository) Update(user *model.User) error {
	return r.db.Save(user).Error
}

func (r *userRepository) List(page, pageSize int) ([]model.User, int64, error) {
	var users []model.User
	var total int64

	r.db.Model(&model.User{}).Count(&total)

	offset := (page - 1) * pageSize
	err := r.db.Offset(offset).Limit(pageSize).Find(&users).Error
	return users, total, err
}

func (r *userRepository) Delete(id uint) error {
	return r.db.Delete(&model.User{}, id).Error
}

// ============================================================
// 文章 Repository
// ============================================================

// PostRepository 文章数据访问接口
type PostRepository interface {
	Create(post *model.Post) error
	FindByID(id uint) (*model.Post, error)
	FindBySlug(slug string) (*model.Post, error)
	Update(post *model.Post) error
	Delete(id uint) error
	List(opts PostListOptions) ([]model.Post, int64, error)
	IncrViewCount(id uint) error
	UpdateStatus(id uint, status model.PostStatus) error
}

// PostListOptions 文章列表查询选项
type PostListOptions struct {
	Page       int
	PageSize   int
	Status     model.PostStatus // 筛选状态（空则不筛选）
	TagID      uint             // 按标签筛选
	CategoryID uint             // 按分类筛选
	AuthorID   uint             // 按作者筛选
	Keyword    string           // 关键词搜索
}

// postRepository 文章仓储实现
type postRepository struct {
	db *gorm.DB
}

// NewPostRepository 创建文章仓储实例
func NewPostRepository(db *gorm.DB) PostRepository {
	return &postRepository{db: db}
}

func (r *postRepository) Create(post *model.Post) error {
	return r.db.Create(post).Error
}

func (r *postRepository) FindByID(id uint) (*model.Post, error) {
	var post model.Post
	// Preload 预加载关联数据（Author、Category、Tags）
	// 避免 N+1 查询问题：1次查询文章 + 1次查询作者 + 1次查询标签 = 3次查询
	// 而不是：N篇文章 × (1次查作者 + 1次查标签) = 2N次查询
	err := r.db.Preload("Author").Preload("Category").Preload("Tags").
		First(&post, id).Error
	if err != nil {
		return nil, err
	}
	return &post, nil
}

func (r *postRepository) FindBySlug(slug string) (*model.Post, error) {
	var post model.Post
	err := r.db.Preload("Author").Preload("Category").Preload("Tags").
		Where("slug = ?", slug).First(&post).Error
	if err != nil {
		return nil, err
	}
	return &post, nil
}

func (r *postRepository) Update(post *model.Post) error {
	// Save 会更新所有字段（包括零值）
	// 如果只想更新部分字段，使用 Updates(map[string]interface{}{...})
	return r.db.Session(&gorm.Session{FullSaveAssociations: true}).Save(post).Error
}

func (r *postRepository) Delete(id uint) error {
	// 软删除：GORM 会设置 deleted_at 字段而不是真正删除
	return r.db.Delete(&model.Post{}, id).Error
}

func (r *postRepository) List(opts PostListOptions) ([]model.Post, int64, error) {
	var posts []model.Post
	var total int64

	// 构建查询（使用方法链）
	query := r.db.Model(&model.Post{}).Preload("Author").Preload("Tags")

	// 动态条件（根据参数追加 WHERE 子句）
	if opts.Status != "" {
		query = query.Where("status = ?", opts.Status)
	}
	if opts.CategoryID > 0 {
		query = query.Where("category_id = ?", opts.CategoryID)
	}
	if opts.AuthorID > 0 {
		query = query.Where("author_id = ?", opts.AuthorID)
	}
	if opts.Keyword != "" {
		// 模糊搜索标题和摘要
		keyword := "%" + opts.Keyword + "%"
		query = query.Where("title LIKE ? OR excerpt LIKE ?", keyword, keyword)
	}
	if opts.TagID > 0 {
		// 通过 JOIN 筛选包含特定标签的文章
		query = query.Joins("JOIN post_tags ON posts.id = post_tags.post_id").
			Where("post_tags.tag_id = ?", opts.TagID)
	}

	// 先查总数
	query.Count(&total)

	// 再查分页数据（按发布时间倒序）
	offset := (opts.Page - 1) * opts.PageSize
	err := query.Order("created_at DESC").Offset(offset).Limit(opts.PageSize).Find(&posts).Error

	return posts, total, err
}

func (r *postRepository) IncrViewCount(id uint) error {
	// 原子自增阅读量（使用 SQL 自增避免并发问题）
	return r.db.Model(&model.Post{}).Where("id = ?", id).
		UpdateColumn("view_count", gorm.Expr("view_count + 1")).Error
}

func (r *postRepository) UpdateStatus(id uint, status model.PostStatus) error {
	return r.db.Model(&model.Post{}).Where("id = ?", id).
		Update("status", status).Error
}

// ============================================================
// 标签 Repository
// ============================================================

// TagRepository 标签数据访问接口
type TagRepository interface {
	Create(tag *model.Tag) error
	FindByID(id uint) (*model.Tag, error)
	FindBySlug(slug string) (*model.Tag, error)
	Update(tag *model.Tag) error
	Delete(id uint) error
	ListAll() ([]model.Tag, error)
	CountPostsByTag(tagID uint) (int64, error)
}

type tagRepository struct {
	db *gorm.DB
}

func NewTagRepository(db *gorm.DB) TagRepository {
	return &tagRepository{db: db}
}

func (r *tagRepository) Create(tag *model.Tag) error {
	return r.db.Create(tag).Error
}

func (r *tagRepository) FindByID(id uint) (*model.Tag, error) {
	var tag model.Tag
	err := r.db.First(&tag, id).Error
	return &tag, err
}

func (r *tagRepository) FindBySlug(slug string) (*model.Tag, error) {
	var tag model.Tag
	err := r.db.Where("slug = ?", slug).First(&tag).Error
	return &tag, err
}

func (r *tagRepository) Update(tag *model.Tag) error {
	return r.db.Save(tag).Error
}

func (r *tagRepository) Delete(id uint) error {
	return r.db.Delete(&model.Tag{}, id).Error
}

func (r *tagRepository) ListAll() ([]model.Tag, error) {
	var tags []model.Tag
	err := r.db.Order("name ASC").Find(&tags).Error
	return tags, err
}

func (r *tagRepository) CountPostsByTag(tagID uint) (int64, error) {
	var count int64
	err := r.db.Model(&model.PostTag{}).Where("tag_id = ?", tagID).Count(&count).Error
	return count, err
}

// ============================================================
// 设置 Repository
// ============================================================

// SettingRepository 系统设置数据访问接口
type SettingRepository interface {
	Get(key string) (*model.Setting, error)
	Set(key, value string) error
	GetGroup(group string) ([]model.Setting, error)
	GetAll() ([]model.Setting, error)
	Delete(key string) error
}

type settingRepository struct {
	db *gorm.DB
}

func NewSettingRepository(db *gorm.DB) SettingRepository {
	return &settingRepository{db: db}
}

func (r *settingRepository) Get(key string) (*model.Setting, error) {
	var setting model.Setting
	err := r.db.Where("key = ?", key).First(&setting).Error
	return &setting, err
}

func (r *settingRepository) Set(key, value string) error {
	// Upsert：存在则更新，不存在则创建
	return r.db.Where(model.Setting{Key: key}).
		Assign(model.Setting{Value: value}).
		FirstOrCreate(&model.Setting{}).Error
}

func (r *settingRepository) GetGroup(group string) ([]model.Setting, error) {
	var settings []model.Setting
	err := r.db.Where("`group` = ?", group).Find(&settings).Error
	return settings, err
}

func (r *settingRepository) GetAll() ([]model.Setting, error) {
	var settings []model.Setting
	err := r.db.Order("`group`, `key`").Find(&settings).Error
	return settings, err
}

func (r *settingRepository) Delete(key string) error {
	return r.db.Where("key = ?", key).Delete(&model.Setting{}).Error
}

// ============================================================
// 单页 Repository
// ============================================================

// PageRepository 单页数据访问接口
type PageRepository interface {
	Create(page *model.Page) error
	FindByID(id uint) (*model.Page, error)
	FindBySlug(slug string) (*model.Page, error)
	Update(page *model.Page) error
	Delete(id uint) error
	List() ([]model.Page, error)
	ListPublished() ([]model.Page, error)
	UpdateStatus(id uint, status model.PageStatus) error
}

type pageRepository struct {
	db *gorm.DB
}

func NewPageRepository(db *gorm.DB) PageRepository {
	return &pageRepository{db: db}
}

func (r *pageRepository) Create(page *model.Page) error {
	return r.db.Create(page).Error
}

func (r *pageRepository) FindByID(id uint) (*model.Page, error) {
	var page model.Page
	err := r.db.Preload("Author").First(&page, id).Error
	if err != nil {
		return nil, err
	}
	return &page, nil
}

func (r *pageRepository) FindBySlug(slug string) (*model.Page, error) {
	var page model.Page
	err := r.db.Preload("Author").Where("slug = ?", slug).First(&page).Error
	if err != nil {
		return nil, err
	}
	return &page, nil
}

func (r *pageRepository) Update(page *model.Page) error {
	return r.db.Save(page).Error
}

func (r *pageRepository) Delete(id uint) error {
	return r.db.Delete(&model.Page{}, id).Error
}

func (r *pageRepository) List() ([]model.Page, error) {
	var pages []model.Page
	err := r.db.Order("sort ASC, created_at DESC").Find(&pages).Error
	return pages, err
}

func (r *pageRepository) ListPublished() ([]model.Page, error) {
	var pages []model.Page
	err := r.db.Where("status = ?", model.PageStatusPublished).
		Order("sort ASC, created_at DESC").Find(&pages).Error
	return pages, err
}

func (r *pageRepository) UpdateStatus(id uint, status model.PageStatus) error {
	return r.db.Model(&model.Page{}).Where("id = ?", id).
		Update("status", status).Error
}

// ============================================================
// 布局配置 Repository
// ============================================================

// LayoutConfigRepository 布局配置数据访问接口
type LayoutConfigRepository interface {
	FindByThemeAndArea(themeID, area string) (*model.LayoutConfig, error)
	Upsert(themeID, area, config string) error
	GetAllByTheme(themeID string) ([]model.LayoutConfig, error)
}

type layoutConfigRepository struct {
	db *gorm.DB
}

func NewLayoutConfigRepository(db *gorm.DB) LayoutConfigRepository {
	return &layoutConfigRepository{db: db}
}

func (r *layoutConfigRepository) FindByThemeAndArea(themeID, area string) (*model.LayoutConfig, error) {
	var cfg model.LayoutConfig
	err := r.db.Where("theme_id = ? AND area = ?", themeID, area).First(&cfg).Error
	if err != nil {
		return nil, err
	}
	return &cfg, nil
}

func (r *layoutConfigRepository) Upsert(themeID, area, config string) error {
	return r.db.Where(model.LayoutConfig{ThemeID: themeID, Area: area}).
		Assign(model.LayoutConfig{Config: config}).
		FirstOrCreate(&model.LayoutConfig{}).Error
}

func (r *layoutConfigRepository) GetAllByTheme(themeID string) ([]model.LayoutConfig, error) {
	var cfgs []model.LayoutConfig
	err := r.db.Where("theme_id = ?", themeID).Find(&cfgs).Error
	return cfgs, err
}
