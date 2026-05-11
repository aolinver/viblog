# Viblog - Vibe Coding 博客系统

> 基于 **Go + Next.js + TailwindCSS** 构建的完全 Vibe Coding 博客系统，代码包含详细注释，适合学习 Go 全栈开发。

## 📚 技术栈

| 端 | 技术 | 用途 |
|---|---|---|
| 后端 | Go 1.22 + Gin | HTTP 框架 |
| 后端 | GORM + MySQL | 数据库 ORM |
| 后端 | Redis | 缓存 |
| 后端 | Zap | 结构化日志 |
| 后端 | JWT | 身份认证 |
| 前端 | Next.js 15 (App Router) | React 框架，SSR/SSG |
| 前端 | TailwindCSS | 原子化 CSS |
| 前端 | TanStack Query | 服务端状态管理 |
| 前端 | Tiptap | 富文本编辑器 |
| 前端 | Zustand | 客户端状态管理 |

## 🏗️ 项目结构

```
viblog/
├── backend/                    # Go 后端
│   ├── cmd/server/main.go      # 程序入口（含启动流程注释）
│   ├── config.yaml             # 配置文件
│   ├── internal/
│   │   ├── config/             # 配置加载（Viper）
│   │   ├── logger/             # 日志系统（Zap）
│   │   ├── database/           # 数据库初始化（GORM）
│   │   ├── cache/              # Redis 缓存
│   │   ├── model/              # 数据库模型（所有表结构）
│   │   ├── auth/               # JWT + 密码哈希
│   │   ├── middleware/         # Gin 中间件（JWT/日志/RBAC）
│   │   ├── plugin/             # 插件系统（钩子机制）
│   │   ├── repository/         # 数据访问层（CRUD）
│   │   ├── service/            # 业务逻辑层
│   │   └── handler/            # HTTP 处理层
│   ├── pkg/
│   │   └── response/           # 统一 API 响应格式
│   └── plugins/
│       └── example/            # 示例插件（版权声明）
├── frontend/                   # Next.js 前端
│   ├── app/
│   │   ├── page.tsx            # 前台首页（SSR）
│   │   ├── post/[slug]/        # 文章详情（SSR + SEO）
│   │   └── admin/              # 后台管理
│   │       ├── layout.tsx      # 后台布局（侧边栏）
│   │       ├── login/          # 登录页
│   │       ├── posts/          # 文章管理
│   │       ├── tags/           # 标签管理
│   │       ├── plugins/        # 插件管理
│   │       └── settings/       # 系统设置
│   ├── components/
│   │   ├── navbar.tsx          # 前台导航
│   │   ├── post-card.tsx       # 文章卡片
│   │   └── providers.tsx       # React Query Provider
│   └── lib/
│       ├── api.ts              # Axios API 客户端（类型安全）
│       ├── store.ts            # Zustand 状态管理
│       └── utils.ts            # 工具函数
└── scripts/
    ├── docker-start.sh         # Docker 一键启动脚本
    ├── dev.sh                  # 本地开发环境一键启动
    ├── init_admin.sh           # 初始化管理员账号
    └── init.sql                # MySQL 初始化 SQL
```

## 🐳 Docker 一键启动（推荐）

> 只需安装 Docker Desktop 或 OrbStack，无需本地安装 Go / MySQL / Redis

### 前提条件

- [Docker Desktop](https://www.docker.com/products/docker-desktop) 或 [OrbStack](https://orbstack.dev)（macOS）

### 启动命令

```bash
# 进入项目目录
cd viblog

# 一键启动所有服务（首次启动会构建镜像，约需 3-5 分钟）
bash scripts/docker-start.sh

# 强制重新构建镜像（代码有改动时使用）
bash scripts/docker-start.sh --build
```

### 启动后访问

> ⚠️ 宿主机端口已与本地服务错开（本地占用了 80 / 3000 / 8080 / 3306 / 6379）

| 地址 | 说明 |
|------|------|
| http://localhost:8888 | 前台页面（Nginx 统一入口）|
| http://localhost:8888/admin | 后台管理 |
| http://localhost:3100 | 直连 Next.js 前端 |
| http://localhost:8090/health | 直连 Go 后端健康检查 |

| Docker 服务 | 宿主机端口 | 容器内端口 | 说明 |
|-------------|-----------|-----------|------|
| Nginx | **8888** | 80 | 统一入口，避开本地 Nginx:80 |
| Next.js | **3100** | 3000 | 避开本地 Node:3000 |
| Go 后端 | **8090** | 8080 | 避开本地服务:8080 |
| MySQL | **3307** | 3306 | 避开本地 MySQL:3306 |
| Redis | **6380** | 6379 | 避开本地 Redis:6379 |

> 初始管理员账号由脚本自动创建：用户名 `admin`，密码 `Admin@123456`

### 常用命令

```bash
bash scripts/docker-start.sh --logs    # 查看实时日志
bash scripts/docker-start.sh --status  # 查看服务状态
bash scripts/docker-start.sh --stop    # 停止所有服务
bash scripts/docker-start.sh --clean   # 停止并删除数据（慎用！）

# 或直接用 docker compose 命令
docker compose logs -f backend    # 只看后端日志
docker compose logs -f frontend   # 只看前端日志
docker compose exec backend sh    # 进入后端容器
docker compose exec mysql mysql -u viblog -pviblog_app_123 viblog  # 进入 MySQL
```

### Docker 架构

```
用户浏览器
     │
     ▼ :80
  ┌──────────┐
  │  Nginx   │  反向代理 + 静态文件
  └──────────┘
   /api/*  /
     │      │
     ▼      ▼
 ┌───────┐ ┌──────────┐
 │  Go   │ │ Next.js  │
 │ :8080 │ │  :3000   │
 └───────┘ └──────────┘
     │
   ┌─┴──────┐
   │        │
   ▼        ▼
┌──────┐ ┌──────┐
│MySQL │ │Redis │
│:3306 │ │:6379 │
└──────┘ └──────┘
```

---

## 🚀 本地开发启动（不用 Docker）

### 1. 环境要求

- Go 1.26+
- Node.js 20+
- MySQL 8.0+
- Redis 7.0+（可选，未连接时缓存功能降级）

### 2. 配置数据库

```bash
# 创建数据库
mysql -u root -p
CREATE DATABASE viblog CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

### 3. 修改配置

编辑 `backend/config.yaml`，修改数据库密码：

```yaml
database:
  password: "你的MySQL密码"
```

### 4. 启动后端

```bash
cd backend
go run cmd/server/main.go
# 服务启动在 http://localhost:8080
```

### 5. 启动前端

```bash
cd frontend
npm install
npm run dev
# 前台：http://localhost:3000
# 后台：http://localhost:3000/admin
```

### 6. 创建管理员账号

```bash
bash scripts/init_admin.sh
# 账号：admin / Admin@12345
```

## 📖 功能清单

### 前台功能
- ✅ 文章列表（分页、搜索、标签筛选）
- ✅ 文章详情（SSR 渲染，SEO 优化）
- ✅ 标签云
- ✅ 响应式布局（移动端适配）
- ✅ 伪静态 URL（`/post/:slug`）

### 后台管理
- ✅ 用户登录/JWT 认证
- ✅ 仪表盘（文章统计）
- ✅ 文章管理（创建/编辑/删除/发布/下架/设为草稿）
- ✅ 富文本编辑器（Tiptap，支持标题/粗体/斜体/代码/图片/链接）
- ✅ 标签管理（创建/编辑/删除/颜色）
- ✅ 系统设置（博客名称/描述/备案号等）
- ✅ 插件管理（激活/停用插件）

### 技术特性
- ✅ **缓存**：文章详情/列表缓存（Redis，15分钟过期）
- ✅ **日志**：结构化 JSON 日志（Zap），请求追踪
- ✅ **认证**：JWT + RBAC 角色权限（admin/editor/guest）
- ✅ **插件系统**：钩子机制（post.before_save 等）
- ✅ **伪静态**：文章 slug 自动生成，URL 美化
- ✅ **软删除**：文章/用户删除不真正删除数据
- ✅ **优雅关闭**：SIGTERM 信号处理
- ✅ **CORS**：精确的跨域配置

## 🔌 插件开发

### 开发步骤

1. 在 `backend/plugins/` 创建新目录（如 `my_plugin`）
2. 实现 `plugin.Plugin` 接口：

```go
type MyPlugin struct{}

func (p *MyPlugin) Name() string        { return "my_plugin" }
func (p *MyPlugin) DisplayName() string  { return "我的插件" }
func (p *MyPlugin) Version() string      { return "1.0.0" }
func (p *MyPlugin) Description() string  { return "插件描述" }
func (p *MyPlugin) Author() string       { return "你的名字" }

func (p *MyPlugin) Activate() error {
    // 注册钩子
    plugin.Global.Hooks.Add(
        plugin.HookPostContent,  // 文章内容渲染时触发
        p.Name(),
        func(data interface{}) (interface{}, error) {
            content := data.(string)
            return content + "<!-- 我的插件添加 -->", nil
        },
        10,  // 优先级
    )
    return nil
}

func (p *MyPlugin) Deactivate() error { return nil }
```

3. 在后台"插件管理"页激活

### 可用钩子

| 钩子名 | 触发时机 | 数据类型 |
|--------|----------|----------|
| `post.before_save` | 文章保存前 | `*model.Post` |
| `post.after_save` | 文章保存后 | `*model.Post` |
| `post.content` | 渲染文章内容 | `string`（HTML）|
| `post.before_publish` | 发布前 | `uint`（文章ID）|
| `user.login` | 用户登录后 | `*model.User` |
| `page.head_html` | 页面 head 注入 | `string`（HTML）|

## 🔑 API 接口

### 认证
| 方法 | 路径 | 说明 |
|------|------|------|
| POST | `/api/auth/register` | 用户注册 |
| POST | `/api/auth/login` | 用户登录 |

### 前台（无需登录）
| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/public/posts` | 文章列表 |
| GET | `/api/public/posts/:id` | 文章详情 |
| GET | `/api/public/posts/slug/:slug` | 按 slug 获取 |
| GET | `/api/public/tags` | 所有标签 |

### 后台（需要 JWT）
| 方法 | 路径 | 权限 |
|------|------|------|
| POST | `/api/posts` | editor+ |
| PUT | `/api/posts/:id` | editor+ |
| DELETE | `/api/posts/:id` | editor+ |
| POST | `/api/posts/:id/publish` | editor+ |
| POST | `/api/posts/:id/unpublish` | editor+ |
| GET/POST/PUT/DELETE | `/api/admin/tags` | admin |
| GET/PUT | `/api/admin/settings` | admin |
| GET | `/api/admin/posts` | admin |

## 📖 学习路线

1. **理解程序流程**：从 `cmd/server/main.go` 开始，跟着注释看启动流程
2. **理解分层架构**：Repository → Service → Handler 三层架构
3. **理解中间件**：`internal/middleware/middleware.go` 中间件链
4. **理解缓存**：`internal/service/service.go` 中的 Cache-Aside 模式
5. **理解插件**：`internal/plugin/plugin.go` 钩子机制
6. **前端学习**：`app/page.tsx`（SSR）→ `app/admin/posts/[id]/page.tsx`（富文本编辑器）
