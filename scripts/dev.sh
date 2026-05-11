#!/bin/bash
# ============================================================
# Viblog 开发环境启动脚本
# 使用方法：chmod +x scripts/dev.sh && ./scripts/dev.sh
# ============================================================

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

echo -e "${BLUE}============================================================${NC}"
echo -e "${BLUE}  Viblog 开发环境启动${NC}"
echo -e "${BLUE}============================================================${NC}"
echo ""

# 1. 检查 MySQL
echo -e "${YELLOW}[1/4] 检查 MySQL 连接...${NC}"
if mysql -u root -p"password" -e "CREATE DATABASE IF NOT EXISTS viblog CHARACTER SET utf8mb4;" 2>/dev/null; then
    echo -e "${GREEN}✓ MySQL 数据库 viblog 已就绪${NC}"
else
    echo -e "${RED}✗ MySQL 连接失败，请确保 MySQL 已启动且密码正确${NC}"
    echo "  修改 config.yaml 中的 database.password"
fi

# 2. 检查 Redis
echo -e "${YELLOW}[2/4] 检查 Redis 连接...${NC}"
if redis-cli ping > /dev/null 2>&1; then
    echo -e "${GREEN}✓ Redis 已就绪${NC}"
else
    echo -e "${YELLOW}⚠ Redis 未启动，缓存功能将不可用（程序仍可运行）${NC}"
fi

# 3. 启动后端
echo -e "${YELLOW}[3/4] 启动 Go 后端服务（端口 8080）...${NC}"
cd backend
go run cmd/server/main.go &
BACKEND_PID=$!
echo -e "${GREEN}✓ 后端启动中 (PID: $BACKEND_PID)${NC}"
cd ..

# 等待后端就绪
sleep 2

# 4. 启动前端
echo -e "${YELLOW}[4/4] 启动 Next.js 前端（端口 3000）...${NC}"
cd frontend
npm run dev &
FRONTEND_PID=$!
echo -e "${GREEN}✓ 前端启动中 (PID: $FRONTEND_PID)${NC}"
cd ..

echo ""
echo -e "${GREEN}============================================================${NC}"
echo -e "${GREEN}  Viblog 启动完成！${NC}"
echo -e "${GREEN}============================================================${NC}"
echo ""
echo -e "  🌐 前台地址：${BLUE}http://localhost:3000${NC}"
echo -e "  ⚙️  后台地址：${BLUE}http://localhost:3000/admin${NC}"
echo -e "  🔧 API地址：${BLUE}http://localhost:8080/api${NC}"
echo -e "  ❤️  健康检查：${BLUE}http://localhost:8080/health${NC}"
echo ""
echo -e "  按 ${RED}Ctrl+C${NC} 停止所有服务"
echo ""

# 等待用户中断
trap "kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; echo ''; echo -e '${YELLOW}服务已停止${NC}'" INT
wait
