#!/bin/bash
# ============================================================
# Viblog Docker 启动脚本
#
# 用法：
#   bash scripts/docker-start.sh          # 启动所有服务
#   bash scripts/docker-start.sh --build  # 强制重新构建镜像
#   bash scripts/docker-start.sh --stop   # 停止所有服务
#   bash scripts/docker-start.sh --clean  # 停止并清理数据卷（危险！）
#   bash scripts/docker-start.sh --logs   # 查看实时日志
#   bash scripts/docker-start.sh --status # 查看服务状态
# ============================================================

# 脚本出错立即退出
set -e

# 颜色输出
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# 项目根目录（脚本所在目录的上级）
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"

echo -e "${BLUE}🚀 Viblog Docker 管理脚本${NC}"
echo -e "${BLUE}项目目录: $PROJECT_DIR${NC}"
echo ""

# 切换到项目根目录
cd "$PROJECT_DIR"

# ── 检查 Docker 是否安装 ──────────────────────────────────────
check_docker() {
    if ! command -v docker &> /dev/null; then
        echo -e "${RED}❌ Docker 未安装，请先安装 Docker Desktop${NC}"
        echo "   下载地址: https://www.docker.com/products/docker-desktop"
        exit 1
    fi
    
    if ! docker info &> /dev/null; then
        echo -e "${RED}❌ Docker 未启动，请先启动 Docker Desktop${NC}"
        exit 1
    fi
    
    echo -e "${GREEN}✅ Docker 已就绪${NC}"
}

# ── 初始化 .env 文件 ──────────────────────────────────────────
init_env() {
    if [ ! -f ".env" ]; then
        echo -e "${YELLOW}⚠️  未找到 .env 文件，从 .env.example 复制...${NC}"
        cp .env.example .env
        echo -e "${GREEN}✅ 已创建 .env 文件，你可以编辑它修改密码等配置${NC}"
    fi
}

# ── 启动服务 ──────────────────────────────────────────────────
start_services() {
    local build_flag=""
    if [ "$1" = "--build" ]; then
        build_flag="--build"
        echo -e "${YELLOW}🔨 重新构建镜像...${NC}"
    fi
    
    echo -e "${BLUE}📦 启动所有服务...${NC}"
    docker compose up -d $build_flag
    
    echo ""
    echo -e "${GREEN}✅ 服务启动完成！${NC}"
    echo ""
    echo -e "${BLUE}📋 服务地址（已避开本地 Nginx:80 / Node:3000 / Go:8080 端口）：${NC}"
    echo -e "   前台页面:   ${GREEN}http://localhost:8888${NC}  ← Nginx 统一入口"
    echo -e "   后台管理:   ${GREEN}http://localhost:8888/admin${NC}"
    echo -e "   直连前端:   ${GREEN}http://localhost:3100${NC}  ← Next.js 直连"
    echo -e "   直连后端:   ${GREEN}http://localhost:8090/api/v1${NC}  ← Go API 直连"
    echo -e "   健康检查:   ${GREEN}http://localhost:8090/health${NC}"
    echo ""
    echo -e "${YELLOW}💡 提示：首次启动需要等待约 1-2 分钟，等 MySQL 初始化完成${NC}"
    echo -e "${YELLOW}💡 查看日志: bash scripts/docker-start.sh --logs${NC}"
    echo ""
    
    # 等待后端就绪后创建管理员账号
    echo -e "${BLUE}⏳ 等待后端服务就绪...${NC}"
    local max_wait=120
    local waited=0
    while [ $waited -lt $max_wait ]; do
        if curl -sf http://localhost:8090/health > /dev/null 2>&1; then
            echo -e "${GREEN}✅ 后端服务已就绪！${NC}"
            break
        fi
        sleep 3
        waited=$((waited + 3))
        echo -n "."
    done
    echo ""
    
    if [ $waited -ge $max_wait ]; then
        echo -e "${YELLOW}⚠️  后端启动超时，请检查日志: docker compose logs backend${NC}"
        return
    fi
    
    # 创建初始管理员（忽略已存在的错误）
    echo -e "${BLUE}👤 创建初始管理员账号...${NC}"
    local response=$(curl -s -X POST http://localhost:8090/api/auth/register \
        -H "Content-Type: application/json" \
        -d '{"username":"admin","email":"admin@viblog.com","password":"Admin@123456","nickname":"管理员"}' 2>/dev/null)
    
    if echo "$response" | grep -q '"code":0\|"message":"success"'; then
        echo -e "${GREEN}✅ 管理员账号创建成功！${NC}"
        echo -e "   用户名: ${GREEN}admin${NC}"
        echo -e "   密码:   ${GREEN}Admin@123456${NC}"
        echo -e "   ${YELLOW}⚠️  请登录后台后立即修改密码！${NC}"
    else
        echo -e "${YELLOW}ℹ️  管理员账号可能已存在，直接登录即可${NC}"
        echo -e "   登录地址: http://localhost/admin"
    fi
}

# ── 处理命令行参数 ─────────────────────────────────────────────
case "${1:-}" in
    --stop)
        echo -e "${YELLOW}🛑 停止所有服务...${NC}"
        docker compose down
        echo -e "${GREEN}✅ 服务已停止${NC}"
        ;;
    --clean)
        echo -e "${RED}⚠️  警告：此操作将删除所有数据（MySQL、Redis 数据卷）！${NC}"
        read -p "确定要继续吗？(输入 yes 确认): " confirm
        if [ "$confirm" = "yes" ]; then
            docker compose down -v
            echo -e "${GREEN}✅ 服务和数据已清理${NC}"
        else
            echo -e "${YELLOW}已取消${NC}"
        fi
        ;;
    --logs)
        echo -e "${BLUE}📜 实时日志（Ctrl+C 退出）...${NC}"
        docker compose logs -f
        ;;
    --status)
        echo -e "${BLUE}📊 服务状态：${NC}"
        docker compose ps
        ;;
    --build)
        check_docker
        init_env
        start_services --build
        ;;
    --help|-h)
        echo "用法："
        echo "  bash scripts/docker-start.sh           启动所有服务"
        echo "  bash scripts/docker-start.sh --build   重新构建并启动"
        echo "  bash scripts/docker-start.sh --stop    停止所有服务"
        echo "  bash scripts/docker-start.sh --clean   停止并清理数据（危险）"
        echo "  bash scripts/docker-start.sh --logs    查看实时日志"
        echo "  bash scripts/docker-start.sh --status  查看服务状态"
        ;;
    "")
        check_docker
        init_env
        start_services
        ;;
    *)
        echo -e "${RED}未知参数: $1${NC}"
        echo "使用 --help 查看帮助"
        exit 1
        ;;
esac
