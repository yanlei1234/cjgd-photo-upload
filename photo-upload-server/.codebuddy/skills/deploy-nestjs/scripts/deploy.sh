#!/bin/bash
# ============================================================
# NestJS 后端一键部署脚本
# 用法: bash deploy.sh
# ============================================================

set -e

# ==================== 配置区 ====================
SERVER_HOST="cjgd.top"
SERVER_USER="root"
SSH_PORT="22"
SSH_KEY="$HOME/.ssh/id_ed25519"
REMOTE_DIR="/opt/service/photo-upload-server"
APP_NAME="photo-upload-server"

# ==================== 颜色 ====================
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

log_info()  { echo -e "${GREEN}[INFO]${NC}  $1"; }
log_warn()  { echo -e "${YELLOW}[WARN]${NC}  $1"; }
log_error() { echo -e "${RED}[ERROR]${NC} $1"; }

# ==================== 初始化 SSH/SCP ====================
init_connection() {
  SSH_CMD="ssh"
  SCP_CMD="scp -r"
  [ -n "$SSH_PORT" ] && { SSH_CMD="$SSH_CMD -p $SSH_PORT"; SCP_CMD="$SCP_CMD -P $SSH_PORT"; }
  [ -n "$SSH_KEY" ]  && { SSH_CMD="$SSH_CMD -i $SSH_KEY"; SCP_CMD="$SCP_CMD -i $SSH_KEY"; }
  SSH_CMD="$SSH_CMD $SERVER_USER@$SERVER_HOST"
}

# ==================== 1. 测试连接 ====================
test_connection() {
  log_info "测试服务器连接..."
  if ! $SSH_CMD "echo ok" > /dev/null 2>&1; then
    log_error "无法连接到 $SERVER_HOST，请检查 SSH 配置"
    exit 1
  fi
  log_info "连接正常"
}

# ==================== 2. 本地构建 ====================
do_build() {
  log_info "正在构建项目..."
  cd "$PROJECT_DIR"
  npm run build
  if [ ! -d "$PROJECT_DIR/dist" ]; then
    log_error "构建失败：dist 目录不存在"
    exit 1
  fi
  log_info "构建完成"
}

# ==================== 3. 打包上传 ====================
do_upload() {
  log_info "正在打包上传..."

  TMP_DIR=$(mktemp -d)
  trap "rm -rf $TMP_DIR" EXIT

  # 打包必要文件
  for file in dist ecosystem.config.js package.json package-lock.json .env; do
    if [ -e "$PROJECT_DIR/$file" ]; then
      cp -r "$PROJECT_DIR/$file" "$TMP_DIR/"
      log_info "  已打包: $file"
    else
      log_warn "  跳过: $file (不存在)"
    fi
  done

  # 上传
  $SSH_CMD "mkdir -p $REMOTE_DIR"
  $SCP_CMD "$TMP_DIR"/* "$SERVER_USER@$SERVER_HOST:$REMOTE_DIR/"
  log_info "上传完成"
}

# ==================== 4. 远程重启 ====================
do_restart() {
  log_info "正在远程安装依赖并重启..."

  $SSH_CMD << ENDSSH
set -e
cd "$REMOTE_DIR"

echo "[INFO] 安装生产依赖..."
npm install --production

echo "[INFO] 重启 PM2 应用..."
if pm2 list | grep -q "$APP_NAME"; then
  pm2 restart "$APP_NAME"
else
  pm2 start ecosystem.config.js
fi

pm2 save

echo ""
echo "========== 部署完成 =========="
pm2 status
ENDSSH

  log_info "远程部署完成"
}

# ==================== 主流程 ====================

PROJECT_DIR="${PROJECT_DIR:-$(pwd)}"

echo ""
log_info "============================================"
log_info "  NestJS 一键部署"
log_info "  目标: $SERVER_USER@$SERVER_HOST:$REMOTE_DIR"
log_info "============================================"
echo ""

init_connection

# 检查本地项目
if [ ! -f "$PROJECT_DIR/package.json" ]; then
  log_error "未找到 package.json，请在项目根目录执行"
  exit 1
fi

test_connection
do_build
do_upload
do_restart

echo ""
log_info "============================================"
log_info "  部署完成!"
log_info "  查看日志: $SSH_CMD \"pm2 logs $APP_NAME\""
log_info "============================================"
echo ""
