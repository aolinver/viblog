// Package middleware 提供 Gin 中间件
//
// 学习要点：
//   - 中间件是 HTTP 请求处理链中的一环，在 Handler 前/后执行
//   - Gin 的中间件通过 c.Next() 调用下一个处理函数
//   - c.Abort() 中止处理链（不再调用后续 Handler）
//   - 中间件执行顺序：Request → M1 → M2 → Handler → M2 → M1 → Response
package middleware

import (
	"strings"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"go.uber.org/zap"

	"viblog/internal/auth"
	"viblog/internal/logger"
	"viblog/internal/model"
	"viblog/pkg/response"
)

// ============================================================
// 请求 ID 中间件
// ============================================================

// RequestID 为每个请求生成唯一 ID，便于日志追踪
// 日志中同一 request_id 的所有记录对应同一个请求的完整生命周期
func RequestID() gin.HandlerFunc {
	return func(c *gin.Context) {
		// 先检查请求头中是否有传入的 Request ID（如来自负载均衡器）
		requestID := c.GetHeader("X-Request-ID")
		if requestID == "" {
			// 生成新的 UUID 作为请求 ID
			requestID = uuid.New().String()
		}

		// 存储到 Context，供后续使用
		c.Set("request_id", requestID)

		// 在响应头中返回，便于客户端关联日志
		c.Header("X-Request-ID", requestID)

		c.Next()
	}
}

// ============================================================
// 日志中间件
// ============================================================

// Logger 记录每个请求的基本信息（耗时、状态码等）
// 学习：结构化日志便于后续用 ELK/Grafana 等工具分析
func Logger() gin.HandlerFunc {
	return func(c *gin.Context) {
		start := time.Now()
		path := c.Request.URL.Path
		query := c.Request.URL.RawQuery
		requestID, _ := c.Get("request_id")

		// 执行请求处理
		c.Next()

		// 请求处理完毕后记录日志
		latency := time.Since(start)
		status := c.Writer.Status()

		fields := []zap.Field{
			zap.String("request_id", requestID.(string)),
			zap.String("method", c.Request.Method),
			zap.String("path", path),
			zap.String("query", query),
			zap.Int("status", status),
			zap.Duration("latency", latency),
			zap.String("ip", c.ClientIP()),
			zap.String("user_agent", c.Request.UserAgent()),
		}

		// 根据状态码选择日志级别
		if status >= 500 {
			logger.Error("服务器错误", fields...)
		} else if status >= 400 {
			logger.Warn("客户端错误", fields...)
		} else {
			logger.Info("请求处理", fields...)
		}
	}
}

// ============================================================
// 认证中间件
// ============================================================

// JWTAuth JWT 认证中间件
// 从请求头 Authorization 提取 Token 并验证
// 验证通过后将用户信息存入 Context，供后续 Handler 使用
func JWTAuth() gin.HandlerFunc {
	return func(c *gin.Context) {
		// 从 Authorization 请求头获取 Token
		// 格式：Authorization: Bearer <token>
		authHeader := c.GetHeader("Authorization")
		if authHeader == "" {
			response.Unauthorized(c, "请先登录")
			return
		}

		// 提取 Bearer Token
		parts := strings.SplitN(authHeader, " ", 2)
		if len(parts) != 2 || parts[0] != "Bearer" {
			response.Unauthorized(c, "认证格式错误，应为 Bearer <token>")
			return
		}

		// 解析并验证 Token
		claims, err := auth.ParseToken(parts[1])
		if err != nil {
			response.Unauthorized(c, "Token 无效或已过期，请重新登录")
			return
		}

		// 将用户信息存入 Context，后续 Handler 可通过 GetCurrentUser() 获取
		c.Set("user_id", claims.UserID)
		c.Set("username", claims.Username)
		c.Set("user_role", claims.Role)

		c.Next()
	}
}

// RequireAdmin 要求管理员权限中间件（必须在 JWTAuth 之后使用）
func RequireAdmin() gin.HandlerFunc {
	return func(c *gin.Context) {
		role, exists := c.Get("user_role")
		if !exists {
			response.Unauthorized(c, "请先登录")
			return
		}
		if role.(model.UserRole) != model.RoleAdmin {
			response.Forbidden(c, "需要管理员权限")
			return
		}
		c.Next()
	}
}

// RequireEditorOrAdmin 要求编辑或管理员权限
func RequireEditorOrAdmin() gin.HandlerFunc {
	return func(c *gin.Context) {
		role, exists := c.Get("user_role")
		if !exists {
			response.Unauthorized(c, "请先登录")
			return
		}
		userRole := role.(model.UserRole)
		if userRole != model.RoleAdmin && userRole != model.RoleEditor {
			response.Forbidden(c, "需要编辑或管理员权限")
			return
		}
		c.Next()
	}
}

// ============================================================
// 获取当前用户信息的辅助函数
// ============================================================

// GetCurrentUserID 从 Context 获取当前用户 ID
func GetCurrentUserID(c *gin.Context) uint {
	if id, exists := c.Get("user_id"); exists {
		return id.(uint)
	}
	return 0
}

// GetCurrentUserRole 从 Context 获取当前用户角色
func GetCurrentUserRole(c *gin.Context) model.UserRole {
	if role, exists := c.Get("user_role"); exists {
		return role.(model.UserRole)
	}
	return ""
}

// ============================================================
// 错误恢复中间件
// ============================================================

// Recovery 捕获 panic，返回 500 错误，避免程序崩溃
func Recovery() gin.HandlerFunc {
	return func(c *gin.Context) {
		defer func() {
			if err := recover(); err != nil {
				requestID, _ := c.Get("request_id")
				logger.Error("发生 panic",
					zap.Any("error", err),
					zap.String("path", c.Request.URL.Path),
					zap.String("request_id", requestID.(string)),
				)
				response.ServerError(c)
			}
		}()
		c.Next()
	}
}
