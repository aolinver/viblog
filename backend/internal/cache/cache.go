// Package cache 负责 Redis 缓存管理
//
// 学习要点：
//   - Redis 用于缓存热点数据（文章列表、文章详情），减少数据库查询
//   - 缓存模式：Cache-Aside（读时回填）—— 先查缓存，没有再查 DB，再写缓存
//   - 缓存必须设置过期时间（TTL），防止内存无限增长
//   - 写数据时需要主动删除相关缓存（防止读到脏数据）
package cache

import (
	"context"
	"encoding/json"
	"fmt"
	"time"

	"github.com/redis/go-redis/v9"

	"viblog/internal/config"
)

// Client 全局 Redis 客户端
var Client *redis.Client

// 默认 Context（Redis 操作需要 context）
var ctx = context.Background()

// Init 初始化 Redis 连接
func Init(cfg *config.RedisConfig) error {
	Client = redis.NewClient(&redis.Options{
		Addr:         cfg.Addr(),       // Redis 地址
		Password:     cfg.Password,     // 密码（无密码留空）
		DB:           cfg.DB,           // 选择的数据库
		PoolSize:     cfg.PoolSize,     // 连接池大小
		MinIdleConns: cfg.MinIdleConns, // 最小空闲连接
		DialTimeout:  5 * time.Second,  // 连接超时
		ReadTimeout:  3 * time.Second,  // 读超时
		WriteTimeout: 3 * time.Second,  // 写超时
	})

	// 测试连接
	if err := Client.Ping(ctx).Err(); err != nil {
		return fmt.Errorf("Redis 连接失败: %w", err)
	}

	return nil
}

// ============================================================
// 通用缓存操作函数
// ============================================================

// Set 将数据序列化为 JSON 后存入 Redis
// key: 缓存键, value: 要缓存的数据, ttl: 过期时间
func Set(key string, value interface{}, ttl time.Duration) error {
	// 序列化为 JSON 字节
	data, err := json.Marshal(value)
	if err != nil {
		return fmt.Errorf("序列化缓存数据失败: %w", err)
	}
	return Client.Set(ctx, key, data, ttl).Err()
}

// Get 从 Redis 获取数据并反序列化到 dest
// 返回 nil 表示成功，返回 ErrCacheMiss 表示缓存不存在
func Get(key string, dest interface{}) error {
	data, err := Client.Get(ctx, key).Bytes()
	if err != nil {
		if err == redis.Nil {
			return ErrCacheMiss // 缓存未命中
		}
		return fmt.Errorf("读取缓存失败: %w", err)
	}

	// 反序列化 JSON 到目标对象
	if err := json.Unmarshal(data, dest); err != nil {
		return fmt.Errorf("反序列化缓存数据失败: %w", err)
	}
	return nil
}

// Delete 删除指定缓存键
func Delete(keys ...string) error {
	return Client.Del(ctx, keys...).Err()
}

// DeleteByPattern 按模式批量删除缓存（例如删除所有文章列表缓存）
// 注意：SCAN 方式比 KEYS 安全，不会阻塞 Redis
func DeleteByPattern(pattern string) error {
	var cursor uint64
	for {
		// SCAN 迭代键（避免一次性加载所有键阻塞 Redis）
		keys, nextCursor, err := Client.Scan(ctx, cursor, pattern, 100).Result()
		if err != nil {
			return fmt.Errorf("扫描缓存键失败: %w", err)
		}

		if len(keys) > 0 {
			if err := Client.Del(ctx, keys...).Err(); err != nil {
				return fmt.Errorf("删除缓存键失败: %w", err)
			}
		}

		cursor = nextCursor
		if cursor == 0 {
			break // 迭代完成
		}
	}
	return nil
}

// Exists 检查缓存键是否存在
func Exists(key string) (bool, error) {
	count, err := Client.Exists(ctx, key).Result()
	return count > 0, err
}

// Incr 原子自增（用于计数器，如文章阅读量）
func Incr(key string) (int64, error) {
	return Client.Incr(ctx, key).Result()
}

// TTL 获取缓存键的剩余过期时间
func TTL(key string) (time.Duration, error) {
	return Client.TTL(ctx, key).Result()
}

// ============================================================
// 预定义缓存键前缀（避免键名冲突）
// ============================================================

const (
	// 文章相关
	KeyPostDetail = "post:detail:%d"        // 文章详情，%d 替换为文章 ID
	KeyPostSlug   = "post:slug:%s"          // 文章 slug，%s 替换为 slug
	KeyPostList   = "post:list:p%d:s%d:t%d" // 文章列表，page/pageSize/tagID
	KeyPostCount  = "post:count:all"        // 文章总数
	KeyPostViews  = "post:views:%d"         // 文章阅读量

	// 标签相关
	KeyTagAll    = "tag:all"       // 所有标签
	KeyTagDetail = "tag:detail:%d" // 标签详情

	// 分类相关
	KeyCategoryAll = "category:all" // 所有分类

	// 用户相关
	KeyUserInfo = "user:info:%d" // 用户信息

	// 设置相关
	KeySettings = "settings:all" // 所有设置项
)

// ============================================================
// 自定义错误
// ============================================================

// ErrCacheMiss 缓存未命中错误
var ErrCacheMiss = fmt.Errorf("cache miss")

// IsCacheMiss 判断是否为缓存未命中错误
func IsCacheMiss(err error) bool {
	return err == ErrCacheMiss
}

// BuildKey 格式化缓存键（防止格式错误）
func BuildKey(format string, args ...interface{}) string {
	return fmt.Sprintf(format, args...)
}

// Close 关闭 Redis 连接
func Close() error {
	if Client != nil {
		return Client.Close()
	}
	return nil
}
