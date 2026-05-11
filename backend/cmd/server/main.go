// Package main 程序入口
//
// 学习要点（程序启动流程）：
//  1. 加载配置文件（config.yaml）
//  2. 初始化日志系统
//  3. 初始化数据库（建立连接 + 自动迁移）
//  4. 初始化 Redis 缓存
//  5. 初始化插件系统
//  6. 初始化依赖注入（Repository → Service → Handler）
//  7. 注册路由
//  8. 启动 HTTP 服务器
//  9. 监听系统信号，优雅关闭
//
// 这就是 Go 全栈应用的完整生命周期
package main

import (
	"context"
	"fmt"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"github.com/gin-contrib/cors"
	"github.com/gin-gonic/gin"
	"go.uber.org/zap"

	"viblog/internal/cache"
	"viblog/internal/config"
	"viblog/internal/database"
	"viblog/internal/handler"
	"viblog/internal/logger"
	"viblog/internal/middleware"
	"viblog/internal/model"
	"viblog/internal/plugin"
	"viblog/internal/repository"
	"viblog/internal/service"
	mdplugin "viblog/plugins/markdown" // Markdown 编辑器插件（init() 自注册）
)

func main() {
	// ============================================================
	// 步骤 1：加载配置
	// ============================================================
	// 默认读取当前目录下的 config.yaml
	// 可以通过环境变量 CONFIG_PATH 指定其他路径
	configPath := os.Getenv("CONFIG_PATH")
	cfg, err := config.Load(configPath)
	if err != nil {
		// 配置加载失败直接退出（快速失败原则）
		fmt.Fprintf(os.Stderr, "加载配置失败: %v\n", err)
		os.Exit(1)
	}

	// ============================================================
	// 步骤 2：初始化日志系统
	// ============================================================
	if err := logger.Init(&cfg.Log); err != nil {
		fmt.Fprintf(os.Stderr, "初始化日志失败: %v\n", err)
		os.Exit(1)
	}
	// 程序退出时确保日志写入磁盘
	defer logger.Sync()

	logger.Info("Viblog 启动中",
		zap.String("version", cfg.App.Version),
		zap.String("env", cfg.App.Env),
		zap.Int("port", cfg.App.Port),
	)

	// ============================================================
	// 步骤 3：初始化数据库
	// ============================================================
	if err := database.Init(&cfg.Database); err != nil {
		logger.Fatal("数据库初始化失败", zap.Error(err))
	}
	defer database.Close()
	logger.Info("数据库连接成功")

	// ============================================================
	// 步骤 4：初始化 Redis 缓存
	// ============================================================
	if err := cache.Init(&cfg.Redis); err != nil {
		// Redis 不可用时降级处理（记录警告，继续启动）
		logger.Warn("Redis 连接失败，缓存功能不可用", zap.Error(err))
	} else {
		defer cache.Close()
		logger.Info("Redis 连接成功")
	}

	// ============================================================
	// 步骤 5：初始化插件系统
	// ============================================================
	plugin.InitGlobal()

	// 导入内置插件包（触发 init() 自注册到待注册列表）
	_ = mdplugin.CreatePlugin() // 仅用于触发包导入

	// 激活 Markdown 编辑器插件（默认启用）
	if err := plugin.Global.Activate("markdown_editor"); err != nil {
		logger.Warn("Markdown 插件激活失败", zap.Error(err))
	} else {
		logger.Info("Markdown 编辑器插件已启用")
	}

	logger.Info("插件系统初始化完成")

	// ============================================================
	// 步骤 5.5：初始化默认数据（首次启动时）
	// ============================================================
	initDefaultPages()

	// ============================================================
	// 步骤 6：依赖注入
	// 顺序：Repository（数据层）→ Service（业务层）→ Handler（HTTP层）
	// 学习：手动依赖注入清晰可见，适合中小项目
	// ============================================================
	db := database.GetDB()

	// Repository 层
	userRepo := repository.NewUserRepository(db)
	postRepo := repository.NewPostRepository(db)
	tagRepo := repository.NewTagRepository(db)
	settingRepo := repository.NewSettingRepository(db)
	pageRepo := repository.NewPageRepository(db)
	layoutRepo := repository.NewLayoutConfigRepository(db)

	// Service 层
	userSvc := service.NewUserService(userRepo)
	postSvc := service.NewPostService(postRepo, tagRepo)
	layoutSvc := service.NewLayoutConfigService(layoutRepo)

	// Handler 层
	userHandler := handler.NewUserHandler(userSvc)
	postHandler := handler.NewPostHandler(postSvc)
	tagHandler := handler.NewTagHandler(tagRepo)
	settingHandler := handler.NewSettingHandler(settingRepo)
	pageHandler := handler.NewPageHandler(pageRepo)
	layoutHandler := handler.NewLayoutHandler(layoutSvc)
	pluginHandler := handler.NewPluginHandler()

	// ============================================================
	// 步骤 7：配置 Gin 和路由
	// ============================================================
	if config.IsProduction() {
		gin.SetMode(gin.ReleaseMode)
	}

	r := gin.New() // 使用 gin.New() 而不是 Default()，自己添加中间件（更可控）

	// 注册全局中间件（执行顺序很重要！）
	r.Use(middleware.Recovery())   // 1. 先捕获 panic，防止崩溃
	r.Use(middleware.RequestID())  // 2. 生成请求 ID
	r.Use(middleware.Logger())     // 3. 记录请求日志（包含请求 ID）

	// CORS 跨域配置
	r.Use(cors.New(cors.Config{
		AllowOrigins:     cfg.CORS.AllowedOrigins,
		AllowMethods:     cfg.CORS.AllowedMethods,
		AllowHeaders:     cfg.CORS.AllowedHeaders,
		ExposeHeaders:    cfg.CORS.ExposeHeaders,
		AllowCredentials: cfg.CORS.AllowCredentials,
		MaxAge:           time.Duration(cfg.CORS.MaxAge) * time.Second,
	}))

	// 健康检查（不需要认证）
	r.GET("/health", func(c *gin.Context) {
		c.JSON(http.StatusOK, gin.H{
			"status":  "ok",
			"version": cfg.App.Version,
			"time":    time.Now().Format(time.RFC3339),
		})
	})

	// ============================================================
	// API 路由注册
	// ============================================================
	api := r.Group("/api")

	// ---- 认证路由（无需 JWT）----
	authGroup := api.Group("/auth")
	{
		authGroup.POST("/register", userHandler.Register) // POST /api/auth/register
		authGroup.POST("/login", userHandler.Login)       // POST /api/auth/login
	}

	// ---- 前台公开路由（无需登录）----
	publicGroup := api.Group("/public")
	{
		publicGroup.GET("/posts", postHandler.List)             // 文章列表
		publicGroup.GET("/posts/:id", postHandler.GetByID)     // 按 ID 获取文章
		publicGroup.GET("/posts/slug/:slug", postHandler.GetBySlug) // 按 slug 获取（伪静态）
		publicGroup.GET("/tags", tagHandler.ListTags)           // 所有标签
		publicGroup.GET("/settings", settingHandler.GetAll)     // 博客公开设置
		publicGroup.GET("/pages", pageHandler.ListPublicPages)      // 已发布单页列表
		publicGroup.GET("/pages/:slug", pageHandler.GetPageBySlug)  // 按 slug 获取单页
		publicGroup.GET("/layouts/:themeId", layoutHandler.GetAllLayouts)   // 主题所有区域布局
		publicGroup.GET("/layouts/:themeId/:area", layoutHandler.GetLayout) // 主题+区域布局
	}

	// ---- 需要登录的路由 ----
	authRequired := api.Group("/")
	authRequired.Use(middleware.JWTAuth()) // 需要 JWT 验证
	{
		// 用户
		authRequired.GET("/user/me", userHandler.GetMe)
		authRequired.PUT("/user/profile", userHandler.UpdateProfile)

		// 文章（编辑/管理员权限）
		postGroup := authRequired.Group("/posts")
		postGroup.Use(middleware.RequireEditorOrAdmin())
		{
			postGroup.POST("", postHandler.Create)          // 创建文章
			postGroup.PUT("/:id", postHandler.Update)       // 更新文章
			postGroup.DELETE("/:id", postHandler.Delete)    // 删除文章
			postGroup.POST("/:id/publish", postHandler.Publish)     // 发布
			postGroup.POST("/:id/unpublish", postHandler.Unpublish) // 下架
		}

		// 管理后台路由（仅管理员）
		adminGroup := authRequired.Group("/admin")
		adminGroup.Use(middleware.RequireAdmin())
		{
			// 标签管理
			adminGroup.GET("/tags", tagHandler.ListTags)
			adminGroup.POST("/tags", tagHandler.CreateTag)
			adminGroup.PUT("/tags/:id", tagHandler.UpdateTag)
			adminGroup.DELETE("/tags/:id", tagHandler.DeleteTag)

			// 系统设置
			adminGroup.GET("/settings", settingHandler.GetAll)
			adminGroup.POST("/settings", settingHandler.SetSetting)
			adminGroup.PUT("/settings/batch", settingHandler.BatchSetSettings)

			// 文章管理（后台可查看所有状态）
			adminGroup.GET("/posts", postHandler.List)

			// 单页管理
			adminGroup.GET("/pages", pageHandler.ListPages)
			adminGroup.GET("/pages/:id", pageHandler.GetPage)
			adminGroup.POST("/pages", pageHandler.CreatePage)
			adminGroup.PUT("/pages/:id", pageHandler.UpdatePage)
			adminGroup.DELETE("/pages/:id", pageHandler.DeletePage)

			// 布局配置管理
			adminGroup.PUT("/layouts/:themeId", layoutHandler.SaveAllLayouts)  // 批量保存
			adminGroup.GET("/layouts/:themeId", layoutHandler.GetAllLayouts)  // 获取主题所有区域配置
			adminGroup.PUT("/layouts/:themeId/:area", layoutHandler.SaveLayout) // 保存单区域配置

			// 插件管理
			adminGroup.GET("/plugins", pluginHandler.List)
			adminGroup.POST("/plugins/:name/activate", pluginHandler.Activate)
			adminGroup.POST("/plugins/:name/deactivate", pluginHandler.Deactivate)
		}
	}

	// ============================================================
	// 步骤 8：启动 HTTP 服务器
	// ============================================================
	server := &http.Server{
		Addr:         fmt.Sprintf(":%d", cfg.App.Port),
		Handler:      r,
		ReadTimeout:  30 * time.Second,  // 读取请求超时
		WriteTimeout: 30 * time.Second,  // 写入响应超时
		IdleTimeout:  120 * time.Second, // 保持连接超时
	}

	// 异步启动服务器（不阻塞主 goroutine，便于监听退出信号）
	go func() {
		logger.Info("服务器启动成功",
			zap.String("address", server.Addr),
			zap.String("docs", fmt.Sprintf("http://localhost:%d/health", cfg.App.Port)),
		)
		if err := server.ListenAndServe(); err != nil && err != http.ErrServerClosed {
			logger.Fatal("服务器启动失败", zap.Error(err))
		}
	}()

	// ============================================================
	// 步骤 9：优雅关闭
	// 监听 SIGTERM / SIGINT 信号（如 Ctrl+C 或 kill 命令）
	// 等待进行中的请求完成后再退出（优雅关闭）
	// ============================================================
	quit := make(chan os.Signal, 1)
	signal.Notify(quit, syscall.SIGINT, syscall.SIGTERM)
	<-quit // 阻塞直到收到信号

	logger.Info("收到退出信号，开始优雅关闭...")

	// 给进行中的请求最多 30 秒完成
	ctx, cancel := context.WithTimeout(context.Background(), 30*time.Second)
	defer cancel()

	if err := server.Shutdown(ctx); err != nil {
		logger.Error("服务器强制关闭", zap.Error(err))
	}

	logger.Info("服务器已关闭")
}

// initDefaultPages 首次启动时写入默认单页（关于、联系）
// 使用 FirstOrCreate 语义：已存在则跳过，不存在则创建
func initDefaultPages() {
	gdb := database.GetDB()

	defaultPages := []model.Page{
		{
			Title:     "关于",
			Slug:      "about",
			Content:   "<h2>关于本站</h2>\n<p>欢迎来到 Viblog！这是一个基于 Go + Next.js 构建的现代博客系统。</p>\n<h3>技术栈</h3>\n<ul>\n<li>后端：Go + Gin + GORM</li>\n<li>前端：Next.js 16 + Tailwind CSS</li>\n<li>数据库：MySQL 8.0</li>\n<li>部署：Docker Compose</li>\n</ul>\n<p>可在后台「单页管理」中编辑此页内容。</p>",
			Excerpt:   "关于本站及技术栈介绍",
			Status:    model.PageStatusPublished,
			AuthorID:  1,
			Sort:      10,
			ShowInNav: true,
			Template:  "default",
		},
	}

	for i := range defaultPages {
		p := &defaultPages[i]
		var existing model.Page
		result := gdb.Where("slug = ?", p.Slug).First(&existing)
		if result.Error != nil {
			// 不存在，创建
			if err := gdb.Create(p).Error; err != nil {
				logger.Warn("创建默认单页失败", zap.String("slug", p.Slug), zap.Error(err))
			} else {
				logger.Info("创建默认单页", zap.String("slug", p.Slug))
			}
		}
	}
}
