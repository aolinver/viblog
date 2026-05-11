// Package handler HTTP 请求处理层
//
// 学习要点：
//   - Handler 负责解析 HTTP 请求，调用 Service，格式化 HTTP 响应
//   - Handler 不包含业务逻辑（只做参数解析 + 结果转换）
//   - binding:"required" 标签配合 c.ShouldBindJSON() 自动验证
//   - 所有错误返回统一格式，通过 response 包处理
package handler

import (
	"net/http"
	"strconv"

	"github.com/gin-gonic/gin"

	"viblog/internal/middleware"
	"viblog/internal/model"
	"viblog/internal/repository"
	"viblog/internal/service"
	"viblog/pkg/response"
)

// ============================================================
// 用户处理器
// ============================================================

// UserHandler 用户相关 HTTP 处理器
type UserHandler struct {
	userSvc service.UserService
}

// NewUserHandler 创建用户处理器
func NewUserHandler(userSvc service.UserService) *UserHandler {
	return &UserHandler{userSvc: userSvc}
}

// Register godoc
// @Summary 用户注册
// @Tags 用户
// @Accept json
// @Produce json
// @Param req body service.RegisterRequest true "注册信息"
// @Success 200 {object} response.Response{data=model.User}
// @Router /api/auth/register [post]
func (h *UserHandler) Register(c *gin.Context) {
	var req service.RegisterRequest
	// ShouldBindJSON：解析 JSON Body 并根据 binding 标签验证
	if err := c.ShouldBindJSON(&req); err != nil {
		response.BadRequest(c, "参数验证失败: "+err.Error())
		return
	}

	user, err := h.userSvc.Register(req)
	if err != nil {
		response.Conflict(c, err.Error())
		return
	}

	response.SuccessWithMsg(c, "注册成功", gin.H{
		"id":       user.ID,
		"username": user.Username,
		"email":    user.Email,
		"role":     user.Role,
	})
}

// Login 用户登录，返回 JWT Token
func (h *UserHandler) Login(c *gin.Context) {
	var req service.LoginRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		response.BadRequest(c, "参数验证失败: "+err.Error())
		return
	}

	token, user, err := h.userSvc.Login(req)
	if err != nil {
		// 登录失败返回 401
		c.JSON(http.StatusUnauthorized, response.Response{
			Code: response.CodeUnauthorized,
			Msg:  err.Error(),
		})
		return
	}

	response.SuccessWithMsg(c, "登录成功", gin.H{
		"token": token,
		"user": gin.H{
			"id":       user.ID,
			"username": user.Username,
			"nickname": user.Nickname,
			"role":     user.Role,
			"avatar":   user.Avatar,
		},
	})
}

// GetMe 获取当前登录用户信息
func (h *UserHandler) GetMe(c *gin.Context) {
	userID := middleware.GetCurrentUserID(c)
	user, err := h.userSvc.GetByID(userID)
	if err != nil {
		response.NotFound(c, "用户不存在")
		return
	}
	response.Success(c, user)
}

// UpdateProfile 更新用户资料
func (h *UserHandler) UpdateProfile(c *gin.Context) {
	var req service.UpdateProfileRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		response.BadRequest(c, err.Error())
		return
	}

	userID := middleware.GetCurrentUserID(c)
	user, err := h.userSvc.UpdateProfile(userID, req)
	if err != nil {
		response.Fail(c, http.StatusInternalServerError, response.CodeError, err.Error())
		return
	}

	response.Success(c, user)
}

// ============================================================
// 文章处理器
// ============================================================

// PostHandler 文章相关 HTTP 处理器
type PostHandler struct {
	postSvc service.PostService
}

// NewPostHandler 创建文章处理器
func NewPostHandler(postSvc service.PostService) *PostHandler {
	return &PostHandler{postSvc: postSvc}
}

// Create 创建文章（需要登录）
func (h *PostHandler) Create(c *gin.Context) {
	var req service.CreatePostRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		response.BadRequest(c, "参数错误: "+err.Error())
		return
	}

	authorID := middleware.GetCurrentUserID(c)
	post, err := h.postSvc.Create(authorID, req)
	if err != nil {
		response.Fail(c, http.StatusInternalServerError, response.CodeError, err.Error())
		return
	}

	response.SuccessWithMsg(c, "文章创建成功", post)
}

// Update 更新文章
func (h *PostHandler) Update(c *gin.Context) {
	id, err := parseUintParam(c, "id")
	if err != nil {
		response.BadRequest(c, "无效的文章 ID")
		return
	}

	var req service.UpdatePostRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		response.BadRequest(c, err.Error())
		return
	}

	authorID := middleware.GetCurrentUserID(c)
	post, err := h.postSvc.Update(id, authorID, req)
	if err != nil {
		response.Fail(c, http.StatusBadRequest, response.CodeError, err.Error())
		return
	}

	response.Success(c, post)
}

// Delete 删除文章
func (h *PostHandler) Delete(c *gin.Context) {
	id, err := parseUintParam(c, "id")
	if err != nil {
		response.BadRequest(c, "无效的文章 ID")
		return
	}

	if err := h.postSvc.Delete(id); err != nil {
		response.Fail(c, http.StatusInternalServerError, response.CodeError, err.Error())
		return
	}

	response.SuccessWithMsg(c, "删除成功", nil)
}

// GetByID 按 ID 获取文章
func (h *PostHandler) GetByID(c *gin.Context) {
	id, err := parseUintParam(c, "id")
	if err != nil {
		response.BadRequest(c, "无效的文章 ID")
		return
	}

	post, err := h.postSvc.GetByID(id)
	if err != nil {
		response.NotFound(c, err.Error())
		return
	}

	// 异步增加阅读量（不影响响应速度）
	h.postSvc.IncrView(id)

	response.Success(c, post)
}

// GetBySlug 按 slug 获取文章（用于前台伪静态 URL）
func (h *PostHandler) GetBySlug(c *gin.Context) {
	slug := c.Param("slug")
	if slug == "" {
		response.BadRequest(c, "slug 不能为空")
		return
	}

	post, err := h.postSvc.GetBySlug(slug)
	if err != nil {
		response.NotFound(c, "文章不存在")
		return
	}

	// 只有已发布的文章才能通过前台访问
	if post.Status != model.PostStatusPublished {
		response.NotFound(c, "文章不存在")
		return
	}

	h.postSvc.IncrView(post.ID)

	response.Success(c, post)
}

// List 获取文章列表
func (h *PostHandler) List(c *gin.Context) {
	// 解析查询参数
	page := parseIntQuery(c, "page", 1)
	pageSize := parseIntQuery(c, "page_size", 10)
	if pageSize > 100 {
		pageSize = 100
	}

	opts := repository.PostListOptions{
		Page:     page,
		PageSize: pageSize,
		Keyword:  c.Query("keyword"),
	}

	// 解析可选过滤参数
	if tagIDStr := c.Query("tag_id"); tagIDStr != "" {
		if tagID, err := strconv.ParseUint(tagIDStr, 10, 64); err == nil {
			opts.TagID = uint(tagID)
		}
	}
	if catIDStr := c.Query("category_id"); catIDStr != "" {
		if catID, err := strconv.ParseUint(catIDStr, 10, 64); err == nil {
			opts.CategoryID = uint(catID)
		}
	}

	// 状态过滤：前台只能看已发布的，后台可以看所有状态
	statusStr := c.Query("status")
	if statusStr == "" {
		// 前台默认只显示已发布
		opts.Status = model.PostStatusPublished
	} else {
		opts.Status = model.PostStatus(statusStr)
	}

	posts, total, err := h.postSvc.List(opts)
	if err != nil {
		response.ServerError(c)
		return
	}

	response.SuccessPage(c, posts, total, page, pageSize)
}

// Publish 发布文章（后台）
func (h *PostHandler) Publish(c *gin.Context) {
	id, err := parseUintParam(c, "id")
	if err != nil {
		response.BadRequest(c, "无效的文章 ID")
		return
	}

	if err := h.postSvc.Publish(id); err != nil {
		response.Fail(c, http.StatusInternalServerError, response.CodeError, err.Error())
		return
	}

	response.SuccessWithMsg(c, "文章已发布", nil)
}

// Unpublish 下架文章（后台）
func (h *PostHandler) Unpublish(c *gin.Context) {
	id, err := parseUintParam(c, "id")
	if err != nil {
		response.BadRequest(c, "无效的文章 ID")
		return
	}

	if err := h.postSvc.Unpublish(id); err != nil {
		response.Fail(c, http.StatusInternalServerError, response.CodeError, err.Error())
		return
	}

	response.SuccessWithMsg(c, "文章已下架", nil)
}

// ============================================================
// 标签处理器
// ============================================================

// TagHandler 标签处理器
type TagHandler struct {
	tagRepo repository.TagRepository
}

func NewTagHandler(tagRepo repository.TagRepository) *TagHandler {
	return &TagHandler{tagRepo: tagRepo}
}

// ListTags 获取所有标签
func (h *TagHandler) ListTags(c *gin.Context) {
	tags, err := h.tagRepo.ListAll()
	if err != nil {
		response.ServerError(c)
		return
	}
	response.Success(c, tags)
}

// CreateTag 创建标签
func (h *TagHandler) CreateTag(c *gin.Context) {
	var tag model.Tag
	if err := c.ShouldBindJSON(&tag); err != nil {
		response.BadRequest(c, err.Error())
		return
	}
	if tag.Slug == "" {
		tag.Slug = service.NormalizeSlug(tag.Name)
	}
	if err := h.tagRepo.Create(&tag); err != nil {
		response.Conflict(c, "标签已存在")
		return
	}
	response.SuccessWithMsg(c, "标签创建成功", tag)
}

// UpdateTag 更新标签
func (h *TagHandler) UpdateTag(c *gin.Context) {
	id, err := parseUintParam(c, "id")
	if err != nil {
		response.BadRequest(c, "无效的标签 ID")
		return
	}

	tag, err := h.tagRepo.FindByID(id)
	if err != nil {
		response.NotFound(c, "标签不存在")
		return
	}

	var req model.Tag
	if err := c.ShouldBindJSON(&req); err != nil {
		response.BadRequest(c, err.Error())
		return
	}
	if req.Name != "" {
		tag.Name = req.Name
	}
	if req.Description != "" {
		tag.Description = req.Description
	}
	if req.Color != "" {
		tag.Color = req.Color
	}

	if err := h.tagRepo.Update(tag); err != nil {
		response.ServerError(c)
		return
	}
	response.Success(c, tag)
}

// DeleteTag 删除标签
func (h *TagHandler) DeleteTag(c *gin.Context) {
	id, err := parseUintParam(c, "id")
	if err != nil {
		response.BadRequest(c, "无效的标签 ID")
		return
	}
	if err := h.tagRepo.Delete(id); err != nil {
		response.ServerError(c)
		return
	}
	response.SuccessWithMsg(c, "删除成功", nil)
}

// ============================================================
// 设置处理器
// ============================================================

// SettingHandler 系统设置处理器
type SettingHandler struct {
	settingRepo repository.SettingRepository
}

func NewSettingHandler(settingRepo repository.SettingRepository) *SettingHandler {
	return &SettingHandler{settingRepo: settingRepo}
}

// GetAll 获取所有设置
func (h *SettingHandler) GetAll(c *gin.Context) {
	settings, err := h.settingRepo.GetAll()
	if err != nil {
		response.ServerError(c)
		return
	}

	// 转换为 key-value map 方便前端使用
	settingMap := make(map[string]string)
	for _, s := range settings {
		settingMap[s.Key] = s.Value
	}

	response.Success(c, settingMap)
}

// SetSetting 设置单个配置项
func (h *SettingHandler) SetSetting(c *gin.Context) {
	var req struct {
		Key   string `json:"key" binding:"required"`
		Value string `json:"value"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		response.BadRequest(c, err.Error())
		return
	}

	if err := h.settingRepo.Set(req.Key, req.Value); err != nil {
		response.ServerError(c)
		return
	}

	// 清除设置缓存
	// cache.Delete(cache.KeySettings)

	response.SuccessWithMsg(c, "设置保存成功", nil)
}

// BatchSetSettings 批量更新设置
func (h *SettingHandler) BatchSetSettings(c *gin.Context) {
	var settings map[string]string
	if err := c.ShouldBindJSON(&settings); err != nil {
		response.BadRequest(c, err.Error())
		return
	}

	for key, value := range settings {
		if err := h.settingRepo.Set(key, value); err != nil {
			response.Fail(c, http.StatusInternalServerError, response.CodeError,
				"保存设置 "+key+" 失败")
			return
		}
	}

	response.SuccessWithMsg(c, "设置批量保存成功", nil)
}

// ============================================================
// 工具函数
// ============================================================

// parseUintParam 解析路由参数中的 uint 类型
func parseUintParam(c *gin.Context, param string) (uint, error) {
	val, err := strconv.ParseUint(c.Param(param), 10, 64)
	if err != nil {
		return 0, err
	}
	return uint(val), nil
}

// parseIntQuery 解析查询参数中的 int 类型，带默认值
func parseIntQuery(c *gin.Context, key string, defaultVal int) int {
	valStr := c.Query(key)
	if valStr == "" {
		return defaultVal
	}
	val, err := strconv.Atoi(valStr)
	if err != nil || val < 1 {
		return defaultVal
	}
	return val
}

// ============================================================
// 单页处理器
// ============================================================

// PageHandler 单页 HTTP 处理器
type PageHandler struct {
	pageRepo repository.PageRepository
}

func NewPageHandler(pageRepo repository.PageRepository) *PageHandler {
	return &PageHandler{pageRepo: pageRepo}
}

// ListPages 获取所有单页（管理员）
func (h *PageHandler) ListPages(c *gin.Context) {
	pages, err := h.pageRepo.List()
	if err != nil {
		response.ServerError(c)
		return
	}
	response.Success(c, pages)
}

// ListPublicPages 获取已发布单页（公开）
func (h *PageHandler) ListPublicPages(c *gin.Context) {
	pages, err := h.pageRepo.ListPublished()
	if err != nil {
		response.ServerError(c)
		return
	}
	response.Success(c, pages)
}

// GetPageBySlug 按 slug 获取单页（公开）
func (h *PageHandler) GetPageBySlug(c *gin.Context) {
	slug := c.Param("slug")
	if slug == "" {
		response.BadRequest(c, "slug 不能为空")
		return
	}
	page, err := h.pageRepo.FindBySlug(slug)
	if err != nil {
		response.NotFound(c, "页面不存在")
		return
	}
	if page.Status != model.PageStatusPublished {
		response.NotFound(c, "页面不存在")
		return
	}
	response.Success(c, page)
}

// GetPage 按 ID 获取单页（管理员）
func (h *PageHandler) GetPage(c *gin.Context) {
	id, err := parseUintParam(c, "id")
	if err != nil {
		response.BadRequest(c, "无效的页面 ID")
		return
	}
	page, err := h.pageRepo.FindByID(id)
	if err != nil {
		response.NotFound(c, "页面不存在")
		return
	}
	response.Success(c, page)
}

// CreatePage 创建单页
func (h *PageHandler) CreatePage(c *gin.Context) {
	var req struct {
		Title      string `json:"title" binding:"required"`
		Slug       string `json:"slug" binding:"required"`
		Content    string `json:"content"`
		Excerpt    string `json:"excerpt"`
		CoverImage string `json:"cover_image"`
		Status     string `json:"status"`
		Sort       int    `json:"sort"`
		ShowInNav  bool   `json:"show_in_nav"`
		Template   string `json:"template"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		response.BadRequest(c, "参数错误: "+err.Error())
		return
	}

	authorID := middleware.GetCurrentUserID(c)
	status := model.PageStatus(req.Status)
	if status == "" {
		status = model.PageStatusDraft
	}
	template := req.Template
	if template == "" {
		template = "default"
	}

	page := &model.Page{
		Title:      req.Title,
		Slug:       req.Slug,
		Content:    req.Content,
		Excerpt:    req.Excerpt,
		CoverImage: req.CoverImage,
		Status:     status,
		AuthorID:   authorID,
		Sort:       req.Sort,
		ShowInNav:  req.ShowInNav,
		Template:   template,
	}

	if err := h.pageRepo.Create(page); err != nil {
		response.Conflict(c, "slug 已存在或创建失败: "+err.Error())
		return
	}
	response.SuccessWithMsg(c, "单页创建成功", page)
}

// UpdatePage 更新单页
func (h *PageHandler) UpdatePage(c *gin.Context) {
	id, err := parseUintParam(c, "id")
	if err != nil {
		response.BadRequest(c, "无效的页面 ID")
		return
	}

	page, err := h.pageRepo.FindByID(id)
	if err != nil {
		response.NotFound(c, "页面不存在")
		return
	}

	var req struct {
		Title      *string `json:"title"`
		Slug       *string `json:"slug"`
		Content    *string `json:"content"`
		Excerpt    *string `json:"excerpt"`
		CoverImage *string `json:"cover_image"`
		Status     *string `json:"status"`
		Sort       *int    `json:"sort"`
		ShowInNav  *bool   `json:"show_in_nav"`
		Template   *string `json:"template"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		response.BadRequest(c, err.Error())
		return
	}

	if req.Title != nil {
		page.Title = *req.Title
	}
	if req.Slug != nil {
		page.Slug = *req.Slug
	}
	if req.Content != nil {
		page.Content = *req.Content
	}
	if req.Excerpt != nil {
		page.Excerpt = *req.Excerpt
	}
	if req.CoverImage != nil {
		page.CoverImage = *req.CoverImage
	}
	if req.Status != nil {
		page.Status = model.PageStatus(*req.Status)
	}
	if req.Sort != nil {
		page.Sort = *req.Sort
	}
	if req.ShowInNav != nil {
		page.ShowInNav = *req.ShowInNav
	}
	if req.Template != nil {
		page.Template = *req.Template
	}

	if err := h.pageRepo.Update(page); err != nil {
		response.ServerError(c)
		return
	}
	response.Success(c, page)
}

// DeletePage 删除单页
func (h *PageHandler) DeletePage(c *gin.Context) {
	id, err := parseUintParam(c, "id")
	if err != nil {
		response.BadRequest(c, "无效的页面 ID")
		return
	}
	if err := h.pageRepo.Delete(id); err != nil {
		response.ServerError(c)
		return
	}
	response.SuccessWithMsg(c, "删除成功", nil)
}

// ============================================================
// 布局配置处理器
// ============================================================

// LayoutHandler 布局配置 HTTP 处理器
type LayoutHandler struct {
	layoutSvc service.LayoutConfigService
}

func NewLayoutHandler(layoutSvc service.LayoutConfigService) *LayoutHandler {
	return &LayoutHandler{layoutSvc: layoutSvc}
}

// GetLayout 获取指定主题+区域的布局配置（公开）
func (h *LayoutHandler) GetLayout(c *gin.Context) {
	themeID := c.Param("themeId")
	area := c.Param("area")
	if themeID == "" || area == "" {
		response.BadRequest(c, "缺少 themeId 或 area 参数")
		return
	}
	cfg, err := h.layoutSvc.GetByThemeAndArea(themeID, area)
	if err != nil {
		response.ServerError(c)
		return
	}
	response.Success(c, map[string]string{"config": cfg})
}

// GetAllLayouts 获取指定主题所有区域的布局配置（公开）
func (h *LayoutHandler) GetAllLayouts(c *gin.Context) {
	themeID := c.Param("themeId")
	if themeID == "" {
		response.BadRequest(c, "缺少 themeId 参数")
		return
	}
	cfgs, err := h.layoutSvc.GetAllByTheme(themeID)
	if err != nil {
		response.ServerError(c)
		return
	}
	response.Success(c, cfgs)
}

// SaveLayout 保存指定主题+区域的布局配置（需要登录）
func (h *LayoutHandler) SaveLayout(c *gin.Context) {
	themeID := c.Param("themeId")
	area := c.Param("area")
	if themeID == "" || area == "" {
		response.BadRequest(c, "缺少 themeId 或 area 参数")
		return
	}
	var req struct {
		Config string `json:"config" binding:"required"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		response.BadRequest(c, "参数错误: "+err.Error())
		return
	}
	if err := h.layoutSvc.Upsert(themeID, area, req.Config); err != nil {
		response.ServerError(c)
		return
	}
	response.SuccessWithMsg(c, "布局配置已保存", nil)
}

// SaveAllLayouts 批量保存布局配置（需要登录）
func (h *LayoutHandler) SaveAllLayouts(c *gin.Context) {
	themeID := c.Param("themeId")
	if themeID == "" {
		response.BadRequest(c, "缺少 themeId 参数")
		return
	}
	var layouts map[string]string
	if err := c.ShouldBindJSON(&layouts); err != nil {
		response.BadRequest(c, "参数错误: "+err.Error())
		return
	}
	for area, config := range layouts {
		if err := h.layoutSvc.Upsert(themeID, area, config); err != nil {
			response.ServerError(c)
			return
		}
	}
	response.SuccessWithMsg(c, "全部布局配置已保存", nil)
}
