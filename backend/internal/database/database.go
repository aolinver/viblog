// Package database 负责数据库连接和初始化
//
// 学习要点：
//   - GORM 是 Go 最流行的 ORM 库，提供链式操作、自动迁移、钩子等功能
//   - 连接池配置对性能至关重要：最大连接数根据服务器配置设置
//   - AutoMigrate 在开发环境自动创建/更新表结构（生产环境用迁移文件）
//   - 使用 GORM Logger 将 SQL 语句输出到我们的 Zap 日志（方便调试）
package database

import (
	"fmt"
	"log"
	"os"
	"time"

	"gorm.io/driver/mysql"
	"gorm.io/gorm"
	gormlogger "gorm.io/gorm/logger"

	"viblog/internal/config"
	"viblog/internal/model"
)

// DB 全局数据库实例
var DB *gorm.DB

// Init 初始化数据库连接
// 学习：GORM 的 Open 函数接受一个 Dialector（方言）和配置项
func Init(cfg *config.DatabaseConfig) error {
	// 1. 配置 GORM 日志（将 SQL 输出到控制台，开发时便于调试）
	gormLog := gormlogger.New(
		log.New(os.Stdout, "\r\n", log.LstdFlags), // 使用标准 log 输出
		gormlogger.Config{
			SlowThreshold:             time.Second,      // 慢查询阈值：超过 1 秒记录警告
			LogLevel:                  gormlogger.Info,  // 记录所有 SQL
			IgnoreRecordNotFoundError: true,             // 忽略 RecordNotFound 错误（不算真正的错误）
			Colorful:                  true,             // 彩色输出
		},
	)

	// 2. 建立 MySQL 连接
	// DSN 格式：user:password@tcp(host:port)/dbname?参数
	db, err := gorm.Open(mysql.Open(cfg.DSN()), &gorm.Config{
		Logger: gormLog,
		// NowFunc 控制 GORM 的时间函数，使用 UTC 时间
		NowFunc: func() time.Time {
			return time.Now().UTC()
		},
		// PrepareStmt 预编译 SQL 语句，提高重复查询性能
		PrepareStmt: true,
	})
	if err != nil {
		return fmt.Errorf("连接数据库失败: %w", err)
	}

	// 3. 获取底层 sql.DB 对象，配置连接池
	sqlDB, err := db.DB()
	if err != nil {
		return fmt.Errorf("获取 sql.DB 失败: %w", err)
	}

	// 连接池配置
	// MaxIdleConns：空闲连接池最大连接数（太多浪费资源，太少增加连接开销）
	sqlDB.SetMaxIdleConns(cfg.MaxIdleConns)
	// MaxOpenConns：同时打开的最大连接数（不能超过 MySQL max_connections）
	sqlDB.SetMaxOpenConns(cfg.MaxOpenConns)
	// ConnMaxLifetime：连接最大复用时间（防止长连接占用过多资源）
	sqlDB.SetConnMaxLifetime(time.Duration(cfg.ConnMaxLifetime) * time.Second)

	// 4. 测试连接
	if err := sqlDB.Ping(); err != nil {
		return fmt.Errorf("数据库 ping 失败: %w", err)
	}

	// 5. 自动迁移（创建/更新表结构）
	// AutoMigrate 只会添加新列和索引，不会删除旧列（安全）
	if err := autoMigrate(db); err != nil {
		return fmt.Errorf("数据库迁移失败: %w", err)
	}

	DB = db
	return nil
}

// autoMigrate 自动创建和更新表结构
// 学习：将所有模型注册到这里，GORM 会自动处理
func autoMigrate(db *gorm.DB) error {
	return db.AutoMigrate(
		&model.User{},       // 用户表
		&model.Post{},       // 文章表
		&model.Tag{},        // 标签表
		&model.PostTag{},    // 文章-标签关联表
		&model.Category{},   // 分类表
		&model.Comment{},    // 评论表
		&model.Setting{},    // 系统设置表
		&model.Plugin{},     // 插件注册表
		&model.Media{},      // 媒体文件表
		&model.VisitLog{},   // 访问日志表
		&model.Page{},       // 单页表
		&model.LayoutConfig{}, // 布局配置表
	)
}

// GetDB 获取数据库实例（可在事务中使用 tx 参数）
func GetDB() *gorm.DB {
	return DB
}

// Close 关闭数据库连接（程序退出时调用）
func Close() error {
	if DB != nil {
		sqlDB, err := DB.DB()
		if err != nil {
			return err
		}
		return sqlDB.Close()
	}
	return nil
}

// WithTransaction 事务封装辅助函数
// 用法：
//
//	err := database.WithTransaction(func(tx *gorm.DB) error {
//	    // 在事务中执行多个操作
//	    if err := tx.Create(&user).Error; err != nil {
//	        return err // 返回 error 会自动回滚
//	    }
//	    return nil // 返回 nil 自动提交
//	})
func WithTransaction(fn func(tx *gorm.DB) error) error {
	return DB.Transaction(fn)
}
