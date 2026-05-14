# MEMORY.md — Viblog 项目工作空间

## 项目：Viblog 博客系统

**位置**：`~/Projects/viblog/`（注意：不是 goblog）

### 技术栈
- 后端：Go (Gin + GORM + Viper) — `viblog/backend/`（module path: `viblog`）
- 前端：Next.js 16 + Tailwind CSS — `viblog/frontend/`
- 数据库：MySQL 8.0，缓存：Redis 7
- 部署：Docker Compose（5 个服务）或本地 nginx+mysql+redis

### Docker 端口映射（宿主机 → 容器）
| 服务 | 宿主机端口 |
|------|----------|
| Nginx（主入口） | **8888** |
| Next.js 前端 | **3100** |
| Go 后端 | **8090** |
| MySQL | **3307** |
| Redis | **6380** |

**访问地址**：http://localhost:8888（前台）、http://localhost:8888/admin（后台）

### 管理员账号
- 用户名：`admin`，密码：`Admin@123456`

### 主题系统 v2（2026-04-08 重构）
- WordPress 式主题架构，每个主题独立目录（Header/Footer/HomeLayout/PostLayout/ArchiveLayout/TagsLayout/PageLayout）
- 3 个内置主题：standard（经典博客）、magazine（杂志大图）、minimal（极简列表）
- 动态加载：`components/theme-loader.tsx`
- ThemeProvider v2 管理主题/暗色/每主题 Customizer
- 导航动态化：Header/Sidebar/Footer 动态加载 show_in_nav 单页

### 单页（Page）系统
- 后端：`model.Page` + `PageRepository` + `PageHandler`，路由 `/api/public/pages` + `/api/admin/pages`
- 前台：`app/pages/[slug]/page.tsx`，访问 URL `/pages/about` 等

### SSR API URL
- `lib/server-api-url.ts` 的 `getServerApiUrl()` 优先用 `INTERNAL_API_URL`
- `docker-compose.yml` 前端容器加 `INTERNAL_API_URL=http://viblog-backend:8080`

### 暗色模式
- `darkMode: 'class'` + localStorage 持久化
- 3 态 ColorMode：light / dark / system
- ThemeProvider + ColorModeSwitcher
- 管理后台顶栏：`ColorModeDropdown` 下拉三态切换

### 本地非 Docker 运行方式（2026-05-11 更新）
- 本地服务：nginx + mysql@8.0 + redis（Homebrew，均已自启）
- 域名：viblog.dev.com → 127.0.0.1（dnsmasq `*.dev.com`）
- Go 后端端口：**8091**（9090/9091 被 Sing-Box 代理占用，避开）
- Next.js 前端端口：**3100**（dev 模式 `npm run dev -- -p 3100`）
- nginx 配置：`/Users/Lin/Services/nginx/conf.d/viblog.conf`
- 前端 `.env.local`：`NEXT_PUBLIC_API_URL=http://viblog.dev.com`，`INTERNAL_API_URL=http://127.0.0.1:8091`
- 数据库：MySQL `viblog` 库，用户 `viblog` / `viblog123`（root 密码：`root`）
- 启动后端：`cd backend && nohup ./bin/server > logs/backend.log 2>&1 &`
- 启动前端：`cd frontend && nohup npm run dev -- -p 3100 > /tmp/viblog-frontend.log 2>&1 &`
