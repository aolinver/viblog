// Package example 示例插件 - 展示如何开发 Viblog 插件
//
// 学习要点（插件开发教程）：
//
//  1. 实现 plugin.Plugin 接口的所有方法
//  2. 在 Activate() 中注册钩子
//  3. 在 Deactivate() 中清理注册的钩子
//  4. 使用 init() 函数自动注册到全局注册表
//
// 插件开发步骤：
//  1. 创建插件目录：plugins/<your-plugin-name>/
//  2. 创建 plugin.go 文件实现 Plugin 接口
//  3. 在主程序中导入你的插件包（触发 init()）
//  4. 在数据库中激活该插件
package example

import (
	"fmt"
	"strings"

	"viblog/internal/model"
	"viblog/internal/plugin"
)

// ============================================================
// 插件结构体
// ============================================================

// ExamplePlugin 示例插件
// 功能：在文章内容末尾自动添加版权声明
type ExamplePlugin struct {
	// 插件私有配置
	copyrightText string
}

// 确保实现了 Plugin 接口（编译时检查）
var _ plugin.Plugin = (*ExamplePlugin)(nil)

// ============================================================
// 实现 Plugin 接口
// ============================================================

func (p *ExamplePlugin) Name() string {
	return "example_copyright" // 唯一标识符
}

func (p *ExamplePlugin) DisplayName() string {
	return "版权声明插件"
}

func (p *ExamplePlugin) Version() string {
	return "1.0.0"
}

func (p *ExamplePlugin) Description() string {
	return "自动在文章末尾添加版权声明，并统计字数"
}

func (p *ExamplePlugin) Author() string {
	return "Viblog Team"
}

// Activate 激活插件：注册所有需要的钩子
func (p *ExamplePlugin) Activate() error {
	// 设置默认版权文字
	p.copyrightText = "本文由 Viblog 博客系统发布，转载请注明出处。"

	// 注册"文章内容渲染"钩子
	// 当前台展示文章内容时，系统会调用这个钩子
	plugin.Global.Hooks.Add(
		plugin.HookPostContent,  // 钩子名称
		p.Name(),                 // 处理器名称（用于调试）
		p.addCopyright,           // 处理函数
		10,                       // 优先级（10 = 正常，越小越先执行）
	)

	// 注册"文章保存前"钩子：统计字数
	plugin.Global.Hooks.Add(
		plugin.HookPostBeforeSave,
		p.Name()+"/word_count",
		p.countWords,
		20,
	)

	fmt.Printf("[%s] 插件已激活\n", p.DisplayName())
	return nil
}

// Deactivate 停用插件：清理注册的钩子
func (p *ExamplePlugin) Deactivate() error {
	// 注意：当前钩子系统按处理器名称移除
	// 更完整的实现应该支持按名称移除单个处理器
	fmt.Printf("[%s] 插件已停用\n", p.DisplayName())
	return nil
}

// ============================================================
// 钩子处理函数
// ============================================================

// addCopyright 在文章内容末尾添加版权声明
// 参数 data 是 string 类型（文章 HTML 内容）
func (p *ExamplePlugin) addCopyright(data interface{}) (interface{}, error) {
	content, ok := data.(string)
	if !ok {
		return data, nil // 类型不匹配，跳过处理
	}

	// 添加版权声明（Markdown 格式）
	copyright := fmt.Sprintf("\n\n---\n\n> %s", p.copyrightText)
	return content + copyright, nil
}

// countWords 统计文章字数并记录
// 参数 data 是 *model.Post 类型
func (p *ExamplePlugin) countWords(data interface{}) (interface{}, error) {
	post, ok := data.(*model.Post)
	if !ok {
		return data, nil
	}

	// 统计中英文字符数（简单实现）
	wordCount := len([]rune(strings.TrimSpace(post.Content)))

	// 可以把字数存到文章的扩展字段或日志
	fmt.Printf("[%s] 文章《%s》字数：%d\n", p.DisplayName(), post.Title, wordCount)

	return post, nil
}

// ============================================================
// 自动注册
// ============================================================

// init 函数在包被导入时自动执行
// 只需在主程序中 import _ "viblog/plugins/example"，插件就会被注册
func init() {
	// 延迟注册（plugin.Global 可能还未初始化，在实际激活时再注册）
	// 实际项目中可以使用 plugin.RegisterFactory 工厂模式
	fmt.Println("[ExamplePlugin] 插件包已加载，等待注册...")
}

// CreatePlugin 插件工厂函数（供插件系统调用）
func CreatePlugin() plugin.Plugin {
	return &ExamplePlugin{}
}
