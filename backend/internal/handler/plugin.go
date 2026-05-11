// Package handler HTTP 请求处理层
package handler

import (
	"github.com/gin-gonic/gin"
	"viblog/internal/plugin"
	"viblog/pkg/response"
)

// PluginHandler 插件管理 HTTP 处理器
type PluginHandler struct{}

func NewPluginHandler() *PluginHandler {
	return &PluginHandler{}
}

// List 获取所有插件列表
func (h *PluginHandler) List(c *gin.Context) {
	plugins := plugin.Global.GetAll()
	response.Success(c, plugins)
}

// Activate 激活插件
func (h *PluginHandler) Activate(c *gin.Context) {
	name := c.Param("name")
	if name == "" {
		response.BadRequest(c, "插件名称不能为空")
		return
	}

	if err := plugin.Global.Activate(name); err != nil {
		response.Fail(c, 400, response.CodeError, "激活失败: "+err.Error())
		return
	}

	response.SuccessWithMsg(c, "插件已激活", nil)
}

// Deactivate 停用插件
func (h *PluginHandler) Deactivate(c *gin.Context) {
	name := c.Param("name")
	if name == "" {
		response.BadRequest(c, "插件名称不能为空")
		return
	}

	if err := plugin.Global.Deactivate(name); err != nil {
		response.Fail(c, 400, response.CodeError, "停用失败: "+err.Error())
		return
	}

	response.SuccessWithMsg(c, "插件已停用", nil)
}
