// Package plugin 实现博客插件系统
//
// 学习要点（插件系统设计）：
//   - 插件系统通过"钩子（Hook）"机制实现，类似 WordPress 的 action/filter
//   - 插件注册钩子 → 核心代码触发钩子 → 插件代码被执行
//   - Go 没有动态加载（plugin 包有诸多限制），我们用接口+注册表实现
//   - 插件只需实现 Plugin 接口，然后在 init() 中注册
//
// 插件系统工作流程：
//  1. 插件在 init() 中调用 plugin.Register(myPlugin)
//  2. 博客启动时激活所有已注册插件
//  3. 博客在关键节点调用 Hooks.Do("hook_name", data)
//  4. 已注册该钩子的插件按优先级顺序执行
package plugin

import (
	"fmt"
	"sort"
	"sync"
)

// ============================================================
// 插件接口定义
// ============================================================

// Plugin 所有插件必须实现的接口
type Plugin interface {
	// Name 返回插件唯一标识符（小写下划线，如 "seo_optimizer"）
	Name() string

	// DisplayName 返回插件展示名称
	DisplayName() string

	// Version 返回版本号（遵循 semver，如 "1.0.0"）
	Version() string

	// Description 返回插件描述
	Description() string

	// Author 返回作者名
	Author() string

	// Activate 插件激活时调用（注册钩子、初始化资源）
	// 返回 error 表示激活失败
	Activate() error

	// Deactivate 插件停用时调用（清理资源）
	Deactivate() error
}

// ============================================================
// 钩子系统
// ============================================================

// HookFunc 钩子函数类型
// data：传入的数据，可以修改并返回（Filter 模式）
// 返回的 interface{} 是处理后的数据
type HookFunc func(data interface{}) (interface{}, error)

// hookHandler 单个钩子处理器（包含优先级）
type hookHandler struct {
	Name     string   // 钩子名称
	Func     HookFunc // 处理函数
	Priority int      // 优先级（越小越先执行）
}

// HookManager 钩子管理器（全局单例）
type HookManager struct {
	mu       sync.RWMutex                  // 读写锁（支持并发安全）
	handlers map[string][]hookHandler      // 钩子名 → 处理器列表
}

// NewHookManager 创建钩子管理器
func NewHookManager() *HookManager {
	return &HookManager{
		handlers: make(map[string][]hookHandler),
	}
}

// Add 注册钩子处理函数
// hookName：钩子名称（如 "post.before_save"）
// name：处理器名称（用于调试）
// fn：处理函数
// priority：优先级（10 = 默认，越小越先执行）
func (h *HookManager) Add(hookName, name string, fn HookFunc, priority int) {
	h.mu.Lock()
	defer h.mu.Unlock()

	h.handlers[hookName] = append(h.handlers[hookName], hookHandler{
		Name:     name,
		Func:     fn,
		Priority: priority,
	})

	// 按优先级排序
	sort.Slice(h.handlers[hookName], func(i, j int) bool {
		return h.handlers[hookName][i].Priority < h.handlers[hookName][j].Priority
	})
}

// Do 触发钩子，依次执行所有注册的处理函数
// data：传入数据，每个处理器的输出作为下一个的输入（过滤器模式）
// 返回：最终处理后的数据
func (h *HookManager) Do(hookName string, data interface{}) (interface{}, error) {
	h.mu.RLock()
	handlers, exists := h.handlers[hookName]
	h.mu.RUnlock()

	if !exists {
		return data, nil // 没有注册该钩子，直接返回原始数据
	}

	result := data
	for _, handler := range handlers {
		var err error
		result, err = handler.Func(result)
		if err != nil {
			return result, fmt.Errorf("钩子 %s 处理器 %s 执行失败: %w", hookName, handler.Name, err)
		}
	}
	return result, nil
}

// Has 检查是否有插件注册了某钩子
func (h *HookManager) Has(hookName string) bool {
	h.mu.RLock()
	defer h.mu.RUnlock()
	_, exists := h.handlers[hookName]
	return exists
}

// Remove 删除某钩子的所有处理器
func (h *HookManager) Remove(hookName string) {
	h.mu.Lock()
	defer h.mu.Unlock()
	delete(h.handlers, hookName)
}

// ============================================================
// 插件注册表
// ============================================================

// Registry 插件注册表（管理所有插件）
type Registry struct {
	mu      sync.RWMutex
	plugins map[string]Plugin  // 已注册插件
	active  map[string]bool    // 激活状态
	Hooks   *HookManager       // 钩子管理器（公开，供插件使用）
}

// NewRegistry 创建插件注册表
func NewRegistry() *Registry {
	return &Registry{
		plugins: make(map[string]Plugin),
		active:  make(map[string]bool),
		Hooks:   NewHookManager(),
	}
}

// 全局注册表实例（启动时初始化）
var Global *Registry

// 待注册插件列表（init() 时收集，InitGlobal() 后统一注册）
var pendingPlugins []Plugin

// Register 注册插件到全局注册表
// 通常在插件文件的 init() 函数中调用
// 如果插件系统未初始化，则放入待注册列表（延迟注册）
func Register(p Plugin) {
	if Global == nil {
		pendingPlugins = append(pendingPlugins, p)
		return
	}
	Global.register(p)
}

// InitGlobal 初始化全局注册表
// 会自动注册所有在 init() 中调用 Register() 的插件
func InitGlobal() {
	Global = NewRegistry()
	// 注册所有延迟收集的插件
	for _, p := range pendingPlugins {
		Global.register(p)
	}
	pendingPlugins = nil // 释放内存
}

func (r *Registry) register(p Plugin) {
	r.mu.Lock()
	defer r.mu.Unlock()

	name := p.Name()
	if _, exists := r.plugins[name]; exists {
		panic(fmt.Sprintf("插件 '%s' 已经注册", name))
	}
	r.plugins[name] = p
}

// Activate 激活插件
func (r *Registry) Activate(name string) error {
	r.mu.Lock()
	defer r.mu.Unlock()

	p, exists := r.plugins[name]
	if !exists {
		return fmt.Errorf("插件 '%s' 未注册", name)
	}

	if r.active[name] {
		return nil // 已经激活，忽略
	}

	if err := p.Activate(); err != nil {
		return fmt.Errorf("激活插件 '%s' 失败: %w", name, err)
	}

	r.active[name] = true
	return nil
}

// Deactivate 停用插件
func (r *Registry) Deactivate(name string) error {
	r.mu.Lock()
	defer r.mu.Unlock()

	p, exists := r.plugins[name]
	if !exists {
		return fmt.Errorf("插件 '%s' 未注册", name)
	}

	if !r.active[name] {
		return nil // 未激活，忽略
	}

	if err := p.Deactivate(); err != nil {
		return fmt.Errorf("停用插件 '%s' 失败: %w", name, err)
	}

	r.active[name] = false
	return nil
}

// GetAll 获取所有已注册插件的信息
func (r *Registry) GetAll() []PluginInfo {
	r.mu.RLock()
	defer r.mu.RUnlock()

	var list []PluginInfo
	for _, p := range r.plugins {
		list = append(list, PluginInfo{
			Name:        p.Name(),
			DisplayName: p.DisplayName(),
			Version:     p.Version(),
			Description: p.Description(),
			Author:      p.Author(),
			IsActive:    r.active[p.Name()],
		})
	}
	return list
}

// PluginInfo 插件信息（用于 API 返回）
type PluginInfo struct {
	Name        string `json:"name"`
	DisplayName string `json:"display_name"`
	Version     string `json:"version"`
	Description string `json:"description"`
	Author      string `json:"author"`
	IsActive    bool   `json:"is_active"`
}

// ============================================================
// 预定义钩子名称常量
// ============================================================

const (
	// 文章钩子
	HookPostBeforeSave    = "post.before_save"    // 文章保存前（可修改内容）
	HookPostAfterSave     = "post.after_save"     // 文章保存后
	HookPostBeforePublish = "post.before_publish" // 文章发布前
	HookPostAfterPublish  = "post.after_publish"  // 文章发布后
	HookPostContent       = "post.content"        // 渲染文章内容（可修改 HTML）

	// 评论钩子
	HookCommentBeforeSave = "comment.before_save" // 评论保存前
	HookCommentAfterSave  = "comment.after_save"  // 评论保存后

	// 页面渲染钩子
	HookHeadHTML   = "page.head_html"   // 页面 <head> 中注入 HTML
	HookFooterHTML = "page.footer_html" // 页面底部注入 HTML

	// SEO 钩子
	HookSEOMeta = "seo.meta" // SEO 元信息

	// 用户钩子
	HookUserLogin    = "user.login"    // 用户登录后
	HookUserRegister = "user.register" // 用户注册后
)
