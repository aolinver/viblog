// Package auth 提供 JWT 认证相关功能
//
// 学习要点：
//   - JWT（JSON Web Token）是一种无状态认证机制
//   - Token 由三部分组成：Header.Payload.Signature
//   - 服务端不存储 Token，通过签名验证真实性
//   - 密码使用 bcrypt 哈希（单向哈希，无法逆向）
package auth

import (
	"errors"
	"fmt"
	"time"

	"github.com/golang-jwt/jwt/v5"
	"golang.org/x/crypto/bcrypt"

	"viblog/internal/config"
	"viblog/internal/model"
)

// ============================================================
// JWT Claims 定义
// ============================================================

// Claims JWT 载荷（存储在 Token 中的信息）
// 学习：不要在 JWT 里存敏感信息（如密码），因为 Base64 解码即可查看
type Claims struct {
	UserID   uint           `json:"user_id"`
	Username string         `json:"username"`
	Role     model.UserRole `json:"role"`
	jwt.RegisteredClaims     // 内嵌标准 Claims（包含 ExpiresAt/IssuedAt 等）
}

// ============================================================
// JWT 工具函数
// ============================================================

// GenerateToken 生成 JWT Token
// 参数：user 用户对象
// 返回：Token 字符串
func GenerateToken(user *model.User) (string, error) {
	cfg := config.Get()

	// 创建 Claims（Token 的数据部分）
	claims := Claims{
		UserID:   user.ID,
		Username: user.Username,
		Role:     user.Role,
		RegisteredClaims: jwt.RegisteredClaims{
			// ExpiresAt：过期时间（必须设置，否则永不过期是安全隐患）
			ExpiresAt: jwt.NewNumericDate(time.Now().Add(
				time.Duration(cfg.App.JWTExpireHours) * time.Hour,
			)),
			// IssuedAt：签发时间
			IssuedAt: jwt.NewNumericDate(time.Now()),
			// Issuer：签发者
			Issuer: cfg.App.Name,
		},
	}

	// 使用 HMAC-SHA256 算法签名（常用且安全）
	token := jwt.NewWithClaims(jwt.SigningMethodHS256, claims)

	// 用密钥签名，生成最终 Token 字符串
	return token.SignedString([]byte(cfg.App.JWTSecret))
}

// ParseToken 解析并验证 JWT Token
// 返回：Claims 载荷，如果 Token 无效则返回 error
func ParseToken(tokenString string) (*Claims, error) {
	cfg := config.Get()

	// 解析 Token，并传入验证回调函数
	token, err := jwt.ParseWithClaims(
		tokenString,
		&Claims{},
		// keyFunc：根据 Token 头部中的算法，返回对应的密钥
		// 这里验证算法类型，防止"none 算法攻击"
		func(token *jwt.Token) (interface{}, error) {
			if _, ok := token.Method.(*jwt.SigningMethodHMAC); !ok {
				return nil, fmt.Errorf("不支持的签名算法: %v", token.Header["alg"])
			}
			return []byte(cfg.App.JWTSecret), nil
		},
	)
	if err != nil {
		return nil, fmt.Errorf("无效的 Token: %w", err)
	}

	// 类型断言：从接口转换为具体的 Claims 类型
	claims, ok := token.Claims.(*Claims)
	if !ok || !token.Valid {
		return nil, errors.New("Token 解析失败")
	}

	return claims, nil
}

// ============================================================
// 密码工具函数
// ============================================================

// HashPassword 将明文密码哈希（使用 bcrypt）
// bcrypt 的 cost 参数越高越安全，但计算越慢（推荐 12-14）
func HashPassword(password string) (string, error) {
	// bcrypt.DefaultCost = 10，这里使用 12 更安全
	bytes, err := bcrypt.GenerateFromPassword([]byte(password), 12)
	if err != nil {
		return "", fmt.Errorf("密码哈希失败: %w", err)
	}
	return string(bytes), nil
}

// CheckPassword 验证明文密码与哈希是否匹配
// bcrypt.CompareHashAndPassword 会自动处理 salt
func CheckPassword(password, hash string) bool {
	err := bcrypt.CompareHashAndPassword([]byte(hash), []byte(password))
	return err == nil
}

// ============================================================
// 从 Gin 上下文获取用户信息
// ============================================================

// contextKey 类型用于避免上下文键冲突
type contextKey string

const UserClaimsKey contextKey = "user_claims"
