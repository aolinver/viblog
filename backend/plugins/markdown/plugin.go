// Package markdown — Markdown 编辑器插件
//
// 功能：
//   1. 提供 MD → HTML 渲染能力（使用 goldmark）
//   2. 注册 post.content 钩子，自动将 Markdown 转换为 HTML
//   3. 注册 page.content 钩子，单页内容同样支持 Markdown
package markdown

import (
	"bytes"
	"fmt"

	"github.com/yuin/goldmark"
	"github.com/yuin/goldmark/extension"
	"github.com/yuin/goldmark/renderer/html"
	"viblog/internal/plugin"
)

// ============================================================
// 插件结构体
// ============================================================

type MarkdownPlugin struct {
	md goldmark.Markdown
}

var _ plugin.Plugin = (*MarkdownPlugin)(nil)

func init() {
	// 注册插件（延迟到 InitGlobal() 后生效）
	plugin.Register(CreatePlugin())
}

func CreatePlugin() plugin.Plugin {
	return &MarkdownPlugin{}
}

// ============================================================
// 实现 Plugin 接口
// ============================================================

func (p *MarkdownPlugin) Name() string        { return "markdown_editor" }
func (p *MarkdownPlugin) DisplayName() string { return "Markdown 编辑器" }
func (p *MarkdownPlugin) Version() string     { return "1.0.0" }
func (p *MarkdownPlugin) Description() string {
	return "为编辑器提供 Markdown 支持：MD→HTML 渲染、GFM 语法、代码高亮"
}
func (p *MarkdownPlugin) Author() string      { return "Viblog Team" }

func (p *MarkdownPlugin) Activate() error {
	// 创建 goldmark 实例，启用 GFM 扩展和代码高亮
		p.md = goldmark.New(
		goldmark.WithExtensions(
			extension.GFM,
			extension.TaskList,
			extension.Strikethrough,
			extension.Table,
			extension.Footnote,
		),
		goldmark.WithRendererOptions(
			html.WithHardWraps(),
			html.WithXHTML(),
			html.WithUnsafe(), // 允许原始 HTML 混合
		),
	)

	// 注册文章内容渲染钩子：将 Markdown 转为 HTML
	plugin.Global.Hooks.Add(
		plugin.HookPostContent,
		p.Name()+".render",
		p.renderContent,
		5, // 高优先级，先执行转换
	)

	// 注册页面内容渲染钩子
	plugin.Global.Hooks.Add(
		"page.content",
		p.Name()+".render_page",
		p.renderContent,
		5,
	)

	fmt.Printf("[MarkdownEditor] 插件已激活\n")
	return nil
}

func (p *MarkdownPlugin) Deactivate() error {
	fmt.Printf("[MarkdownEditor] 插件已停用\n")
	return nil
}

// ============================================================
// 核心功能：Markdown → HTML 渲染
// ============================================================

// renderContent 钩子处理函数
// 输入：string（可能是 Markdown 或 HTML）
// 输出：string（始终为 HTML）
func (p *MarkdownPlugin) renderContent(data interface{}) (interface{}, error) {
	content, ok := data.(string)
	if !ok || content == "" {
		return data, nil
	}

	// 如果看起来已经是 HTML（以 < 开头），不做转换
	if isHTML(content) {
		return content, nil
	}

	// Markdown → HTML 转换
	var buf bytes.Buffer
	err := p.md.Convert([]byte(content), &buf)
	if err != nil {
		// 转换失败时返回原文，不阻断流程
		fmt.Printf("[MarkdownEditor] 转换警告: %v\n", err)
		return data, nil
	}

	return buf.String(), nil
}

// RenderToString 公开的渲染方法（供其他包直接调用）
func (p *MarkdownPlugin) RenderToString(md string) (string, error) {
	var buf bytes.Buffer
	err := p.md.Convert([]byte(md), &buf)
	return buf.String(), err
}

// ============================================================
// 工具函数
// ============================================================

// isHTML 判断内容是否已经为 HTML 格式
func isHTML(content string) bool {
	if len(content) == 0 {
		return false
	}
	// 去掉前导空白
	for i := 0; i < len(content); i++ {
		c := content[i]
		switch c {
		case ' ', '\t', '\n', '\r':
			continue
		case '<':
			return true
		default:
			return false
		}
	}
	return false
}
