#!/bin/bash
# ============================================================
# 初始化脚本：创建管理员账号
# 使用方法：bash scripts/init_admin.sh
# ============================================================

API_URL="http://localhost:8080"

echo "创建管理员账号..."
curl -s -X POST "${API_URL}/api/auth/register" \
  -H "Content-Type: application/json" \
  -d '{
    "username": "admin",
    "email": "admin@viblog.com",
    "password": "Admin@12345",
    "nickname": "管理员"
  }' | python3 -m json.tool

echo ""
echo "如果注册成功，请使用以下账号登录："
echo "  用户名：admin"
echo "  密码：Admin@12345"
echo "  后台地址：http://localhost:3000/admin/login"
echo ""
echo "⚠️  请登录后立即修改密码！"
