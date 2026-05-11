// Package service 业务逻辑层
//
// 学习要点：
//   - Service 层包含所有业务规则，不依赖 HTTP（不导入 gin）
//   - Service 通过接口依赖 Repository（便于测试）
//   - 缓存逻辑在 Service 层处理（不在 Repository 也不在 Handler）
//   - 插件钩子在 Service 关键节点触发
package service

import (
	"errors"
	"fmt"
	"regexp"
	"strings"
	"time"
	"unicode"

	"go.uber.org/zap"
	"gorm.io/gorm"

	"viblog/internal/auth"
	"viblog/internal/cache"
	"viblog/internal/logger"
	"viblog/internal/model"
	"viblog/internal/plugin"
	"viblog/internal/repository"
)

// ============================================================
// 用户服务
// ============================================================

// UserService 用户业务接口
type UserService interface {
	Register(req RegisterRequest) (*model.User, error)
	Login(req LoginRequest) (string, *model.User, error)
	GetByID(id uint) (*model.User, error)
	UpdateProfile(id uint, req UpdateProfileRequest) (*model.User, error)
}

// RegisterRequest 注册请求
type RegisterRequest struct {
	Username string `json:"username" binding:"required,min=3,max=50"`
	Email    string `json:"email" binding:"required,email"`
	Password string `json:"password" binding:"required,min=8"`
	Nickname string `json:"nickname"`
}

// LoginRequest 登录请求
type LoginRequest struct {
	Username string `json:"username" binding:"required"`
	Password string `json:"password" binding:"required"`
}

// UpdateProfileRequest 更新用户信息请求
type UpdateProfileRequest struct {
	Nickname string `json:"nickname"`
	Avatar   string `json:"avatar"`
	Bio      string `json:"bio"`
}

// userService 用户服务实现
type userService struct {
	userRepo repository.UserRepository
}

// NewUserService 创建用户服务
func NewUserService(userRepo repository.UserRepository) UserService {
	return &userService{userRepo: userRepo}
}

// Register 用户注册
func (s *userService) Register(req RegisterRequest) (*model.User, error) {
	// 1. 检查用户名是否已存在
	existing, err := s.userRepo.FindByUsername(req.Username)
	if existing != nil {
		return nil, fmt.Errorf("用户名 '%s' 已被使用", req.Username)
	}
	if err != nil && !errors.Is(err, gorm.ErrRecordNotFound) {
		return nil, fmt.Errorf("查询用户名失败: %w", err)
	}

	// 2. 检查邮箱是否已存在
	existingByEmail, err := s.userRepo.FindByEmail(req.Email)
	if existingByEmail != nil {
		return nil, fmt.Errorf("邮箱 '%s' 已被注册", req.Email)
	}
	if err != nil && !errors.Is(err, gorm.ErrRecordNotFound) {
		return nil, fmt.Errorf("查询邮箱失败: %w", err)
	}

	// 3. 哈希密码（绝不明文存储）
	hashedPassword, err := auth.HashPassword(req.Password)
	if err != nil {
		return nil, fmt.Errorf("密码处理失败: %w", err)
	}

	// 4. 创建用户
	nickname := req.Nickname
	if nickname == "" {
		nickname = req.Username
	}

	// 4. 第一个注册的用户自动成为管理员
	_, total, err := s.userRepo.List(1, 1)
	if err != nil {
		return nil, fmt.Errorf("检查用户数失败: %w", err)
	}
	role := model.RoleEditor
	if total == 0 {
		role = model.RoleAdmin // 第一个用户 → 管理员
	}

	user := &model.User{
		Username: req.Username,
		Email:    req.Email,
		Password: hashedPassword,
		Nickname: nickname,
		Role:     role,
		IsActive: true,
	}

	if err := s.userRepo.Create(user); err != nil {
		return nil, fmt.Errorf("创建用户失败: %w", err)
	}

	// 5. 触发注册钩子（插件可以在这里发送欢迎邮件等）
	if plugin.Global != nil {
		plugin.Global.Hooks.Do(plugin.HookUserRegister, user)
	}

	logger.Info("用户注册成功",
		zap.String("username", user.Username),
		zap.Uint("user_id", user.ID),
	)

	return user, nil
}

// Login 用户登录，返回 JWT Token
func (s *userService) Login(req LoginRequest) (string, *model.User, error) {
	// 1. 查找用户
	user, err := s.userRepo.FindByUsername(req.Username)
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return "", nil, fmt.Errorf("用户名或密码错误") // 不透露具体原因（安全）
		}
		return "", nil, fmt.Errorf("查询用户失败: %w", err)
	}

	// 2. 验证密码
	if !auth.CheckPassword(req.Password, user.Password) {
		logger.Warn("登录失败：密码错误", zap.String("username", req.Username))
		return "", nil, fmt.Errorf("用户名或密码错误")
	}

	// 3. 检查用户状态
	if !user.IsActive {
		return "", nil, fmt.Errorf("账号已被禁用")
	}

	// 4. 生成 JWT Token
	token, err := auth.GenerateToken(user)
	if err != nil {
		return "", nil, fmt.Errorf("生成 Token 失败: %w", err)
	}

	// 5. 更新最后登录时间
	now := time.Now()
	user.LastLogin = &now
	s.userRepo.Update(user)

	// 6. 触发登录钩子
	if plugin.Global != nil {
		plugin.Global.Hooks.Do(plugin.HookUserLogin, user)
	}

	logger.Info("用户登录成功", zap.String("username", user.Username))

	return token, user, nil
}

func (s *userService) GetByID(id uint) (*model.User, error) {
	user, err := s.userRepo.FindByID(id)
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, fmt.Errorf("用户不存在")
		}
		return nil, err
	}
	return user, nil
}

func (s *userService) UpdateProfile(id uint, req UpdateProfileRequest) (*model.User, error) {
	user, err := s.userRepo.FindByID(id)
	if err != nil {
		return nil, fmt.Errorf("用户不存在")
	}

	if req.Nickname != "" {
		user.Nickname = req.Nickname
	}
	if req.Avatar != "" {
		user.Avatar = req.Avatar
	}
	if req.Bio != "" {
		user.Bio = req.Bio
	}

	if err := s.userRepo.Update(user); err != nil {
		return nil, fmt.Errorf("更新失败: %w", err)
	}

	// 清除用户缓存
	cache.Delete(fmt.Sprintf(cache.KeyUserInfo, id))

	return user, nil
}

// ============================================================
// 文章服务
// ============================================================

// PostService 文章业务接口
type PostService interface {
	Create(authorID uint, req CreatePostRequest) (*model.Post, error)
	Update(id uint, authorID uint, req UpdatePostRequest) (*model.Post, error)
	Delete(id uint) error
	GetByID(id uint) (*model.Post, error)
	GetBySlug(slug string) (*model.Post, error)
	List(opts repository.PostListOptions) ([]model.Post, int64, error)
	Publish(id uint) error
	Unpublish(id uint) error
	IncrView(id uint)
}

// CreatePostRequest 创建文章请求
type CreatePostRequest struct {
	Title      string   `json:"title" binding:"required,max=255"`
	Slug       string   `json:"slug"`                 // 为空则自动生成
	Excerpt    string   `json:"excerpt"`
	Content    string   `json:"content" binding:"required"`
	CoverImage string   `json:"cover_image"`
	CategoryID *uint    `json:"category_id"`
	TagIDs     []uint   `json:"tag_ids"`
	Status     string   `json:"status"`               // draft | published
	IsFeatured bool     `json:"is_featured"`
}

// UpdatePostRequest 更新文章请求
type UpdatePostRequest struct {
	Title      string   `json:"title"`
	Slug       string   `json:"slug"`
	Excerpt    string   `json:"excerpt"`
	Content    string   `json:"content"`
	CoverImage string   `json:"cover_image"`
	CategoryID *uint    `json:"category_id"`
	TagIDs     []uint   `json:"tag_ids"`
	IsFeatured bool     `json:"is_featured"`
}

type postService struct {
	postRepo repository.PostRepository
	tagRepo  repository.TagRepository
}

// NewPostService 创建文章服务
func NewPostService(postRepo repository.PostRepository, tagRepo repository.TagRepository) PostService {
	return &postService{postRepo: postRepo, tagRepo: tagRepo}
}

// Create 创建文章
func (s *postService) Create(authorID uint, req CreatePostRequest) (*model.Post, error) {
	// 生成 slug（如果未提供）
	slug := req.Slug
	if slug == "" {
		slug = GenerateSlug(req.Title)
	} else {
		slug = NormalizeSlug(slug)
	}

	// 确保 slug 唯一（追加数字后缀）
	slug, err := s.ensureUniqueSlug(slug, 0)
	if err != nil {
		return nil, err
	}

	// 确定状态
	status := model.PostStatusDraft
	if req.Status == string(model.PostStatusPublished) {
		status = model.PostStatusPublished
	}

	post := &model.Post{
		Title:      req.Title,
		Slug:       slug,
		Excerpt:    req.Excerpt,
		Content:    req.Content,
		CoverImage: req.CoverImage,
		CategoryID: req.CategoryID,
		AuthorID:   authorID,
		Status:     status,
		IsFeatured: req.IsFeatured,
	}

	// 设置发布时间
	if status == model.PostStatusPublished {
		now := time.Now()
		post.PublishedAt = &now
	}

	// 触发保存前钩子（插件可以修改文章内容）
	if plugin.Global != nil {
		if result, err := plugin.Global.Hooks.Do(plugin.HookPostBeforeSave, post); err == nil {
			if p, ok := result.(*model.Post); ok {
				post = p
			}
		}
	}

	// 关联标签
	if len(req.TagIDs) > 0 {
		var tags []model.Tag
		for _, tagID := range req.TagIDs {
			tag, err := s.tagRepo.FindByID(tagID)
			if err == nil {
				tags = append(tags, *tag)
			}
		}
		post.Tags = tags
	}

	if err := s.postRepo.Create(post); err != nil {
		return nil, fmt.Errorf("创建文章失败: %w", err)
	}

	// 触发保存后钩子
	if plugin.Global != nil {
		plugin.Global.Hooks.Do(plugin.HookPostAfterSave, post)
	}

	// 清除文章列表缓存
	cache.DeleteByPattern("post:list:*")

	logger.Info("文章创建成功",
		zap.Uint("post_id", post.ID),
		zap.String("title", post.Title),
		zap.Uint("author_id", authorID),
	)

	return post, nil
}

// Update 更新文章
func (s *postService) Update(id uint, authorID uint, req UpdatePostRequest) (*model.Post, error) {
	post, err := s.postRepo.FindByID(id)
	if err != nil {
		return nil, fmt.Errorf("文章不存在")
	}

	// 更新字段
	if req.Title != "" {
		post.Title = req.Title
	}
	if req.Content != "" {
		post.Content = req.Content
	}
	if req.Excerpt != "" {
		post.Excerpt = req.Excerpt
	}
	if req.CoverImage != "" {
		post.CoverImage = req.CoverImage
	}
	if req.CategoryID != nil {
		post.CategoryID = req.CategoryID
	}
	post.IsFeatured = req.IsFeatured

	// 更新 slug（如果提供）
	if req.Slug != "" && req.Slug != post.Slug {
		slug, err := s.ensureUniqueSlug(NormalizeSlug(req.Slug), id)
		if err != nil {
			return nil, err
		}
		post.Slug = slug
	}

	// 更新标签关联
	if req.TagIDs != nil {
		var tags []model.Tag
		for _, tagID := range req.TagIDs {
			tag, err := s.tagRepo.FindByID(tagID)
			if err == nil {
				tags = append(tags, *tag)
			}
		}
		post.Tags = tags
	}

	if err := s.postRepo.Update(post); err != nil {
		return nil, fmt.Errorf("更新文章失败: %w", err)
	}

	// 清除缓存
	cache.Delete(fmt.Sprintf(cache.KeyPostDetail, id))
	cache.Delete(fmt.Sprintf(cache.KeyPostSlug, post.Slug))
	cache.DeleteByPattern("post:list:*")

	return post, nil
}

// Delete 删除文章（软删除）
func (s *postService) Delete(id uint) error {
	if err := s.postRepo.Delete(id); err != nil {
		return fmt.Errorf("删除文章失败: %w", err)
	}
	// 清除缓存
	cache.Delete(fmt.Sprintf(cache.KeyPostDetail, id))
	cache.DeleteByPattern("post:list:*")
	return nil
}

// GetByID 按 ID 获取文章（带缓存）
func (s *postService) GetByID(id uint) (*model.Post, error) {
	cacheKey := fmt.Sprintf(cache.KeyPostDetail, id)

	// 1. 先查缓存
	var post model.Post
	if err := cache.Get(cacheKey, &post); err == nil {
		return &post, nil // 缓存命中
	}

	// 2. 缓存未命中，查数据库
	p, err := s.postRepo.FindByID(id)
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, fmt.Errorf("文章不存在")
		}
		return nil, err
	}

	// 3. 写入缓存（15分钟过期）
	cache.Set(cacheKey, p, 15*time.Minute)

	return p, nil
}

// GetBySlug 按 slug 获取文章（带缓存）
func (s *postService) GetBySlug(slug string) (*model.Post, error) {
	cacheKey := fmt.Sprintf(cache.KeyPostSlug, slug)

	var post model.Post
	if err := cache.Get(cacheKey, &post); err == nil {
		return &post, nil
	}

	p, err := s.postRepo.FindBySlug(slug)
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, fmt.Errorf("文章不存在")
		}
		return nil, err
	}

	cache.Set(cacheKey, p, 15*time.Minute)
	return p, nil
}

// List 获取文章列表（带缓存）
func (s *postService) List(opts repository.PostListOptions) ([]model.Post, int64, error) {
	// 只缓存公开列表（不带筛选条件的）
	if opts.Status == model.PostStatusPublished && opts.TagID == 0 &&
		opts.CategoryID == 0 && opts.Keyword == "" {
		cacheKey := fmt.Sprintf(cache.KeyPostList, opts.Page, opts.PageSize, opts.TagID)
		var cached struct {
			Posts []model.Post
			Total int64
		}
		if err := cache.Get(cacheKey, &cached); err == nil {
			return cached.Posts, cached.Total, nil
		}
	}

	posts, total, err := s.postRepo.List(opts)
	if err != nil {
		return nil, 0, err
	}

	return posts, total, nil
}

// Publish 发布文章
func (s *postService) Publish(id uint) error {
	if plugin.Global != nil {
		plugin.Global.Hooks.Do(plugin.HookPostBeforePublish, id)
	}

	if err := s.postRepo.UpdateStatus(id, model.PostStatusPublished); err != nil {
		return fmt.Errorf("发布文章失败: %w", err)
	}

	// 清除缓存
	cache.Delete(fmt.Sprintf(cache.KeyPostDetail, id))
	cache.DeleteByPattern("post:list:*")

	if plugin.Global != nil {
		plugin.Global.Hooks.Do(plugin.HookPostAfterPublish, id)
	}

	return nil
}

// Unpublish 下架文章
func (s *postService) Unpublish(id uint) error {
	if err := s.postRepo.UpdateStatus(id, model.PostStatusOffline); err != nil {
		return fmt.Errorf("下架文章失败: %w", err)
	}
	cache.Delete(fmt.Sprintf(cache.KeyPostDetail, id))
	cache.DeleteByPattern("post:list:*")
	return nil
}

// IncrView 增加文章阅读量（异步，不影响响应速度）
func (s *postService) IncrView(id uint) {
	go func() {
		if err := s.postRepo.IncrViewCount(id); err != nil {
			logger.Error("更新阅读量失败", zap.Uint("post_id", id), zap.Error(err))
		}
	}()
}

// ============================================================
// 工具函数：Slug 生成
// ============================================================

// GenerateSlug 从标题生成 URL 友好的 slug
// 例如："Hello World! 你好" → "hello-world"
// 中文标题使用拼音（这里简化为移除非ASCII字符）
func GenerateSlug(title string) string {
	// 转小写
	slug := strings.ToLower(title)

	// 保留字母、数字、空格和连字符
	var result []rune
	for _, r := range slug {
		if unicode.IsLetter(r) || unicode.IsDigit(r) {
			if r > 127 {
				// 非 ASCII 字符（如中文）跳过（实际项目可集成拼音转换）
				continue
			}
			result = append(result, r)
		} else if unicode.IsSpace(r) || r == '-' {
			// 空格和连字符转换为 -
			if len(result) > 0 && result[len(result)-1] != '-' {
				result = append(result, '-')
			}
		}
	}

	// 移除首尾连字符
	slug = strings.Trim(string(result), "-")

	// 如果 slug 为空（全是中文），使用时间戳
	if slug == "" {
		slug = fmt.Sprintf("post-%d", time.Now().Unix())
	}

	return slug
}

// NormalizeSlug 规范化 slug（移除特殊字符，转小写）
func NormalizeSlug(s string) string {
	// 只保留字母、数字、连字符
	reg := regexp.MustCompile(`[^a-z0-9-]`)
	slug := reg.ReplaceAllString(strings.ToLower(s), "-")
	// 合并多个连字符
	reg2 := regexp.MustCompile(`-+`)
	slug = reg2.ReplaceAllString(slug, "-")
	return strings.Trim(slug, "-")
}

// ensureUniqueSlug 确保 slug 唯一（如果已存在则追加数字后缀）

// ============================================================
// 布局配置服务
// ============================================================

// LayoutConfigService 布局配置业务接口
type LayoutConfigService interface {
	GetByThemeAndArea(themeID, area string) (string, error)
	Upsert(themeID, area, config string) error
	GetAllByTheme(themeID string) (map[string]string, error)
}

type layoutConfigService struct {
	layoutRepo repository.LayoutConfigRepository
}

func NewLayoutConfigService(layoutRepo repository.LayoutConfigRepository) LayoutConfigService {
	return &layoutConfigService{layoutRepo: layoutRepo}
}

func (s *layoutConfigService) GetByThemeAndArea(themeID, area string) (string, error) {
	cfg, err := s.layoutRepo.FindByThemeAndArea(themeID, area)
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return "{}", nil
		}
		return "{}", err
	}
	return cfg.Config, nil
}

func (s *layoutConfigService) Upsert(themeID, area, config string) error {
	return s.layoutRepo.Upsert(themeID, area, config)
}

func (s *layoutConfigService) GetAllByTheme(themeID string) (map[string]string, error) {
	cfgs, err := s.layoutRepo.GetAllByTheme(themeID)
	if err != nil {
		return nil, err
	}
	result := make(map[string]string)
	for _, c := range cfgs {
		result[c.Area] = c.Config
	}
	return result, nil
}

// ensureUniqueSlug 确保 slug 唯一（如果已存在则追加数字后缀）
func (s *postService) ensureUniqueSlug(slug string, excludeID uint) (string, error) {
	candidate := slug
	for i := 1; i <= 100; i++ {
		existing, err := s.postRepo.FindBySlug(candidate)
		if err != nil || (existing != nil && existing.ID == excludeID) {
			return candidate, nil // slug 可用
		}
		candidate = fmt.Sprintf("%s-%d", slug, i)
	}
	return "", fmt.Errorf("无法生成唯一的 slug")
}
