// Package logger 负责初始化和管理结构化日志
//
// 学习要点：
//   - 使用 Zap 库（Go 生态最快的结构化日志库）
//   - 结构化日志：每条日志都是 key-value 对，便于日志系统查询和报警
//   - 支持同时输出到控制台和文件（生产环境通常只文件）
//   - 使用 zapcore.NewTee 将多个输出目标合并
//   - 日志文件使用 lumberjack 自动轮转（按大小/时间分割）
package logger

import (
	"fmt"
	"os"
	"path/filepath"

	"go.uber.org/zap"
	"go.uber.org/zap/zapcore"

	"viblog/internal/config"
)

// 全局日志实例
var (
	Log        *zap.Logger        // 原始 Logger（用于 With 字段）
	SugaredLog *zap.SugaredLogger // 语法糖 Logger（支持 printf 风格）
)

// Init 初始化日志系统
// 根据配置决定输出目标（控制台/文件/两者）和日志级别
func Init(cfg *config.LogConfig) error {
	// 1. 解析日志级别
	level, err := parseLevel(cfg.Level)
	if err != nil {
		return fmt.Errorf("解析日志级别失败: %w", err)
	}

	// 2. 配置编码器
	// 生产环境用 JSON 格式（便于日志系统解析）
	// 开发环境用彩色控制台格式（便于人工阅读）
	encoderConfig := zapcore.EncoderConfig{
		TimeKey:        "time",            // 时间字段名
		LevelKey:       "level",           // 级别字段名
		NameKey:        "logger",          // Logger名称字段名
		CallerKey:      "caller",          // 调用位置字段名
		MessageKey:     "msg",             // 消息字段名
		StacktraceKey:  "stacktrace",      // 堆栈字段名
		LineEnding:     zapcore.DefaultLineEnding,
		EncodeLevel:    zapcore.LowercaseColorLevelEncoder, // 带颜色的小写级别
		EncodeTime:     zapcore.TimeEncoderOfLayout("2006-01-02 15:04:05.000"), // 时间格式
		EncodeDuration: zapcore.SecondsDurationEncoder,
		EncodeCaller:   zapcore.ShortCallerEncoder, // 短路径显示调用位置
	}

	var cores []zapcore.Core

	// 3. 控制台输出（开发友好的彩色格式）
	if cfg.Output == "console" || cfg.Output == "both" {
		consoleCore := zapcore.NewCore(
			zapcore.NewConsoleEncoder(encoderConfig), // 控制台格式编码器
			zapcore.AddSync(os.Stdout),               // 输出到标准输出
			level,
		)
		cores = append(cores, consoleCore)
	}

	// 4. 文件输出（结构化 JSON 格式）
	if cfg.Output == "file" || cfg.Output == "both" {
		// 确保日志目录存在
		logDir := filepath.Dir(cfg.FilePath)
		if err := os.MkdirAll(logDir, 0755); err != nil {
			return fmt.Errorf("创建日志目录失败: %w", err)
		}

		// 文件使用 JSON 编码（便于后续日志系统解析）
		fileEncoderConfig := encoderConfig
		fileEncoderConfig.EncodeLevel = zapcore.LowercaseLevelEncoder // 文件不需要颜色

		// 打开日志文件（追加模式）
		logFile, err := os.OpenFile(cfg.FilePath, os.O_APPEND|os.O_CREATE|os.O_WRONLY, 0644)
		if err != nil {
			return fmt.Errorf("打开日志文件失败: %w", err)
		}

		fileCore := zapcore.NewCore(
			zapcore.NewJSONEncoder(fileEncoderConfig), // JSON 格式编码器
			zapcore.AddSync(logFile),                  // 输出到文件
			level,
		)
		cores = append(cores, fileCore)
	}

	if len(cores) == 0 {
		return fmt.Errorf("至少需要配置一个日志输出目标")
	}

	// 5. 合并所有输出目标
	// zapcore.NewTee 将日志同时发送到所有 core
	combinedCore := zapcore.NewTee(cores...)

	// 6. 构建 Logger
	// zap.AddCaller() 记录调用位置（文件名+行号）
	// zap.AddCallerSkip(0) 跳过的调用栈层数
	Log = zap.New(combinedCore,
		zap.AddCaller(),                // 添加调用位置信息
		zap.AddCallerSkip(0),
		zap.AddStacktrace(zap.ErrorLevel), // Error 级别以上记录堆栈
	)

	// SugaredLog 提供更简便的 API，内部性能略低但语法更友好
	SugaredLog = Log.Sugar()

	return nil
}

// Info 全局快捷函数 - 记录 Info 级别日志
// 学习：在业务代码中直接调用这些函数，无需传递 logger 实例
func Info(msg string, fields ...zap.Field) {
	Log.Info(msg, fields...)
}

// Warn 记录 Warn 级别日志（出现了不预期的情况，但程序还能正常运行）
func Warn(msg string, fields ...zap.Field) {
	Log.Warn(msg, fields...)
}

// Error 记录 Error 级别日志（需要关注的错误）
func Error(msg string, fields ...zap.Field) {
	Log.Error(msg, fields...)
}

// Debug 记录 Debug 级别日志（仅开发环境使用）
func Debug(msg string, fields ...zap.Field) {
	Log.Debug(msg, fields...)
}

// Fatal 记录 Fatal 级别日志并退出程序
func Fatal(msg string, fields ...zap.Field) {
	Log.Fatal(msg, fields...)
}

// With 创建带有额外字段的子 Logger（用于传递请求 ID 等上下文信息）
// 示例：reqLogger := logger.With(zap.String("request_id", "abc123"))
//
//	reqLogger.Info("处理请求") // 日志会自动包含 request_id 字段
func With(fields ...zap.Field) *zap.Logger {
	return Log.With(fields...)
}

// Sync 刷新缓冲区（程序退出前调用，确保日志写入磁盘）
func Sync() error {
	return Log.Sync()
}

// parseLevel 将字符串日志级别转换为 zapcore.Level
func parseLevel(level string) (zapcore.Level, error) {
	var zapLevel zapcore.Level
	if err := zapLevel.UnmarshalText([]byte(level)); err != nil {
		return zapcore.InfoLevel, fmt.Errorf("无效的日志级别 '%s'，可选值: debug|info|warn|error", level)
	}
	return zapLevel, nil
}
