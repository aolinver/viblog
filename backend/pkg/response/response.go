// Package response 提供统一的 API 响应格式
//
// 学习要点：
//   - 统一响应格式让前端处理更简单，所有响应有相同结构
//   - 使用 HTTP 状态码 + 业务错误码的双重机制
//   - 分页响应单独封装，包含元数据（总数、总页数等）
package response

import (
	"net/http"

	"github.com/gin-gonic/gin"
)

// ============================================================
// 响应结构体
// ============================================================

// Response 标准 API 响应结构
// 所有接口都返回这个格式：
//
//	{
//	  "code": 0,           // 0 表示成功，非 0 表示错误
//	  "msg": "success",   // 提示信息
//	  "data": {...}       // 数据载荷（失败时可能为 null）
//	}
type Response struct {
	Code int         `json:"code"`          // 业务错误码
	Msg  string      `json:"msg"`           // 提示信息
	Data interface{} `json:"data"`          // 数据载荷
}

// PageMeta 分页元数据
type PageMeta struct {
	Page       int   `json:"page"`        // 当前页码
	PageSize   int   `json:"page_size"`   // 每页条数
	Total      int64 `json:"total"`       // 总条数
	TotalPages int   `json:"total_pages"` // 总页数
}

// PageData 分页数据
type PageData struct {
	List interface{} `json:"list"` // 数据列表
	Meta PageMeta    `json:"meta"` // 分页元数据
}

// ============================================================
// 业务错误码定义
// ============================================================

const (
	CodeSuccess      = 0     // 成功
	CodeError        = 1000  // 通用错误
	CodeValidate     = 1001  // 参数验证失败
	CodeUnauthorized = 1002  // 未授权
	CodeForbidden    = 1003  // 禁止访问
	CodeNotFound     = 1004  // 资源不存在
	CodeConflict     = 1005  // 资源冲突（如重复）
	CodeServerError  = 5000  // 服务器内部错误
)

// ============================================================
// 响应辅助函数
// ============================================================

// Success 返回成功响应
// 用法：response.Success(c, gin.H{"id": 1})
func Success(c *gin.Context, data interface{}) {
	c.JSON(http.StatusOK, Response{
		Code: CodeSuccess,
		Msg:  "success",
		Data: data,
	})
}

// SuccessWithMsg 返回带自定义消息的成功响应
func SuccessWithMsg(c *gin.Context, msg string, data interface{}) {
	c.JSON(http.StatusOK, Response{
		Code: CodeSuccess,
		Msg:  msg,
		Data: data,
	})
}

// SuccessPage 返回分页成功响应
func SuccessPage(c *gin.Context, list interface{}, total int64, page, pageSize int) {
	totalPages := int(total) / pageSize
	if int(total)%pageSize > 0 {
		totalPages++
	}
	c.JSON(http.StatusOK, Response{
		Code: CodeSuccess,
		Msg:  "success",
		Data: PageData{
			List: list,
			Meta: PageMeta{
				Page:       page,
				PageSize:   pageSize,
				Total:      total,
				TotalPages: totalPages,
			},
		},
	})
}

// Fail 返回失败响应（通用）
func Fail(c *gin.Context, httpStatus, code int, msg string) {
	c.JSON(httpStatus, Response{
		Code: code,
		Msg:  msg,
		Data: nil,
	})
	c.Abort() // 中止后续处理
}

// BadRequest 400 参数错误
func BadRequest(c *gin.Context, msg string) {
	Fail(c, http.StatusBadRequest, CodeValidate, msg)
}

// Unauthorized 401 未认证
func Unauthorized(c *gin.Context, msg string) {
	Fail(c, http.StatusUnauthorized, CodeUnauthorized, msg)
}

// Forbidden 403 无权限
func Forbidden(c *gin.Context, msg string) {
	Fail(c, http.StatusForbidden, CodeForbidden, msg)
}

// NotFound 404 资源不存在
func NotFound(c *gin.Context, msg string) {
	Fail(c, http.StatusNotFound, CodeNotFound, msg)
}

// Conflict 409 资源冲突
func Conflict(c *gin.Context, msg string) {
	Fail(c, http.StatusConflict, CodeConflict, msg)
}

// ServerError 500 服务器错误（不暴露内部错误详情）
func ServerError(c *gin.Context) {
	Fail(c, http.StatusInternalServerError, CodeServerError, "服务器内部错误，请稍后重试")
}
