// Package config 负责加载和管理应用配置
//
// 学习要点：
//   - 使用 Viper 库统一管理配置，支持 YAML / 环境变量 / 命令行参数
//   - 配置在启动时就校验，缺少必要项直接 panic，避免运行时才发现配置错误
//   - 结构体标签 `mapstructure` 与 Viper 绑定，实现类型安全访问
//   - 单例模式保证全局只有一份配置实例
package config

import (
	"fmt"
	"strings"
	"sync"

	"github.com/spf13/viper"
)

// ============================================================
// 配置结构体定义
// 每个子结构体对应 config.yaml 中的一个顶层节点
// ============================================================

// Config 全局配置根结构
type Config struct {
	App        AppConfig        `mapstructure:"app"`
	Database   DatabaseConfig   `mapstructure:"database"`
	Redis      RedisConfig      `mapstructure:"redis"`
	Log        LogConfig        `mapstructure:"log"`
	CORS       CORSConfig       `mapstructure:"cors"`
	Pagination PaginationConfig `mapstructure:"pagination"`
}

// AppConfig 应用基础配置
type AppConfig struct {
	Name           string `mapstructure:"name"`
	Version        string `mapstructure:"version"`
	Env            string `mapstructure:"env"`
	Port           int    `mapstructure:"port"`
	Debug          bool   `mapstructure:"debug"`
	JWTSecret      string `mapstructure:"jwt_secret"`
	JWTExpireHours int    `mapstructure:"jwt_expire_hours"`
	UploadDir      string `mapstructure:"upload_dir"`
}

// DatabaseConfig MySQL 数据库配置
type DatabaseConfig struct {
	Host            string `mapstructure:"host"`
	Port            int    `mapstructure:"port"`
	User            string `mapstructure:"user"`
	Password        string `mapstructure:"password"`
	DBName          string `mapstructure:"dbname"`
	Charset         string `mapstructure:"charset"`
	MaxIdleConns    int    `mapstructure:"max_idle_conns"`
	MaxOpenConns    int    `mapstructure:"max_open_conns"`
	ConnMaxLifetime int    `mapstructure:"conn_max_lifetime"`
}

// DSN 生成 MySQL 连接字符串
// 格式：user:password@tcp(host:port)/dbname?charset=...&parseTime=True&loc=Local
func (d *DatabaseConfig) DSN() string {
	return fmt.Sprintf(
		"%s:%s@tcp(%s:%d)/%s?charset=%s&parseTime=True&loc=Local",
		d.User, d.Password, d.Host, d.Port, d.DBName, d.Charset,
	)
}

// RedisConfig Redis 缓存配置
type RedisConfig struct {
	Host         string `mapstructure:"host"`
	Port         int    `mapstructure:"port"`
	Password     string `mapstructure:"password"`
	DB           int    `mapstructure:"db"`
	PoolSize     int    `mapstructure:"pool_size"`
	MinIdleConns int    `mapstructure:"min_idle_conns"`
	CacheTTL     int    `mapstructure:"cache_ttl"`
}

// Addr 返回 Redis 地址字符串
func (r *RedisConfig) Addr() string {
	return fmt.Sprintf("%s:%d", r.Host, r.Port)
}

// LogConfig 日志配置
type LogConfig struct {
	Level      string `mapstructure:"level"`
	Output     string `mapstructure:"output"`
	FilePath   string `mapstructure:"file_path"`
	MaxSize    int    `mapstructure:"max_size"`
	MaxBackups int    `mapstructure:"max_backups"`
	MaxAge     int    `mapstructure:"max_age"`
	Compress   bool   `mapstructure:"compress"`
}

// CORSConfig 跨域配置
type CORSConfig struct {
	AllowedOrigins   []string `mapstructure:"allowed_origins"`
	AllowedMethods   []string `mapstructure:"allowed_methods"`
	AllowedHeaders   []string `mapstructure:"allowed_headers"`
	ExposeHeaders    []string `mapstructure:"expose_headers"`
	AllowCredentials bool     `mapstructure:"allow_credentials"`
	MaxAge           int      `mapstructure:"max_age"`
}

// PaginationConfig 分页配置
type PaginationConfig struct {
	DefaultPageSize int `mapstructure:"default_page_size"`
	MaxPageSize     int `mapstructure:"max_page_size"`
}

// ============================================================
// 单例实例管理
// ============================================================

var (
	instance *Config  // 全局唯一配置实例
	once     sync.Once // 保证只初始化一次
)

// Load 加载配置文件并返回配置实例
// 参数 configPath：配置文件路径，空字符串则使用默认路径（当前目录下的 config.yaml）
//
// 调用流程：
//  1. 设置 Viper 读取规则（文件路径、格式）
//  2. 自动绑定环境变量（支持运行时覆盖）
//  3. 解析到 Config 结构体
//  4. 验证必要配置项
func Load(configPath string) (*Config, error) {
	var err error

	once.Do(func() {
		v := viper.New()

		// 设置配置文件
		if configPath != "" {
			v.SetConfigFile(configPath)
		} else {
			v.AddConfigPath(".")       // 当前目录
			v.AddConfigPath("../")    // 父目录（用于测试）
			v.SetConfigName("config") // 文件名（不含扩展名）
			v.SetConfigType("yaml")   // 文件格式
		}

		// 自动读取环境变量
		// 规则：DATABASE_HOST 对应 database.host（点替换为下划线，全大写）
		// 示例：
		//   DATABASE_HOST=mysql       → database.host = "mysql"
		//   DATABASE_PASSWORD=xxx     → database.password = "xxx"
		//   REDIS_HOST=redis          → redis.host = "redis"
		//   REDIS_PASSWORD=xxx        → redis.password = "xxx"
		//   APP_JWT_SECRET=xxx        → app.jwt_secret = "xxx"
		v.AutomaticEnv()
		v.SetEnvKeyReplacer(strings.NewReplacer(".", "_"))

		// 显式绑定关键环境变量（双重保险）
		// 这样即使 key 格式不完全匹配也能正确读取
		_ = v.BindEnv("database.host", "DATABASE_HOST")
		_ = v.BindEnv("database.port", "DATABASE_PORT")
		_ = v.BindEnv("database.user", "DATABASE_USER")
		_ = v.BindEnv("database.password", "DATABASE_PASSWORD")
		_ = v.BindEnv("database.dbname", "DATABASE_DBNAME")
		_ = v.BindEnv("redis.host", "REDIS_HOST")
		_ = v.BindEnv("redis.port", "REDIS_PORT")
		_ = v.BindEnv("redis.password", "REDIS_PASSWORD")
		_ = v.BindEnv("app.jwt_secret", "APP_JWT_SECRET")
		_ = v.BindEnv("app.env", "APP_ENV")
		_ = v.BindEnv("app.debug", "APP_DEBUG")

		// 读取配置文件
		if err = v.ReadInConfig(); err != nil {
			err = fmt.Errorf("读取配置文件失败: %w", err)
			return
		}

		// 将配置解析到结构体
		cfg := &Config{}
		if err = v.Unmarshal(cfg); err != nil {
			err = fmt.Errorf("解析配置失败: %w", err)
			return
		}

		// 验证必要配置
		if err = validate(cfg); err != nil {
			return
		}

		instance = cfg
	})

	if err != nil {
		return nil, err
	}
	return instance, nil
}

// Get 获取已加载的配置实例（必须先调用 Load）
func Get() *Config {
	if instance == nil {
		panic("配置未初始化，请先调用 config.Load()")
	}
	return instance
}

// IsProduction 判断是否为生产环境
func IsProduction() bool {
	return Get().App.Env == "production"
}

// ============================================================
// 内部工具函数
// ============================================================

// validate 验证必要配置项，缺少则报错（快速失败原则）
func validate(cfg *Config) error {
	if cfg.App.JWTSecret == "" {
		return fmt.Errorf("app.jwt_secret 不能为空")
	}
	if cfg.Database.Host == "" {
		return fmt.Errorf("database.host 不能为空")
	}
	if cfg.Database.DBName == "" {
		return fmt.Errorf("database.dbname 不能为空")
	}
	return nil
}
