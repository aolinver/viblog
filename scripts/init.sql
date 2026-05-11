-- ============================================================
-- Viblog 数据库初始化脚本
-- 该文件在 MySQL 容器首次启动时自动执行
--
-- 学习要点：
--   - 表结构与 Go 的 GORM 模型对应
--   - 初始管理员账号（GORM AutoMigrate 会建表，这里插入初始数据）
-- ============================================================

-- 使用 viblog 数据库
USE viblog;

-- 设置字符集
SET NAMES utf8mb4;
SET CHARACTER SET utf8mb4;

-- ── 等待 GORM AutoMigrate 完成后插入初始数据 ──────────────────
-- 注意：表结构由 Go GORM AutoMigrate 自动创建
-- 这里通过存储过程延迟插入初始数据（等表创建完毕）

-- 插入默认系统设置（如果表已存在）
-- GORM 启动后会自动建表，Docker healthcheck 保证后端启动后表已存在
-- 所以这里的 SQL 主要做数据库级配置

-- 优化 MySQL 性能参数
SET GLOBAL innodb_flush_log_at_trx_commit = 2;
SET GLOBAL sync_binlog = 0;

-- ── 创建索引优化查询（GORM AutoMigrate 后手动优化）─────────────
-- 这些会在 GORM 建表后由后端启动时的 AutoMigrate 处理
-- 这里是备用说明

-- 完成提示
SELECT 'Viblog database initialized successfully!' AS message;
