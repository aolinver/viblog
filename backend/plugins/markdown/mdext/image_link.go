// Package mdext — Markdown 编辑器插件的自定义 goldmark 扩展（预留）
package mdext

// ImageLink 扩展：让图片支持链接包裹
// 当前版本暂不启用复杂扩展，保留结构以便后续扩展
type ImageLink struct{}

func NewImageLink() *ImageLink { return &ImageLink{} }
