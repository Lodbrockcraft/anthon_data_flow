#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BACKEND_DIR="$PROJECT_DIR/backend"
FRONTEND_DIR="$PROJECT_DIR/frontend"

GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

info()    { echo -e "${GREEN}[INFO]${NC} $1"; }
warn()    { echo -e "${YELLOW}[WARN]${NC} $1"; }
error()   { echo -e "${RED}[ERROR]${NC} $1"; exit 1; }

echo ""
echo "======================================"
echo "   Anthon Data Flow - Setup"
echo "======================================"
echo ""

# --- Check Python ---
if command -v python3 &>/dev/null; then
    PY_VERSION=$(python3 -c 'import sys; print(f"{sys.version_info.major}.{sys.version_info.minor}")')
    MAJOR=$(echo $PY_VERSION | cut -d. -f1)
    MINOR=$(echo $PY_VERSION | cut -d. -f2)
    if [ "$MAJOR" -lt 3 ] || ([ "$MAJOR" -eq 3 ] && [ "$MINOR" -lt 10 ]); then
        error "Python 3.10+ required. Found: $PY_VERSION"
    fi
    info "Python $PY_VERSION found ✓"
else
    error "Python 3 not found. Install with: sudo apt install python3"
fi

# --- Create virtual environment ---
if [ ! -d "$BACKEND_DIR/venv" ]; then
    info "Creating Python virtual environment..."
    python3 -m venv "$BACKEND_DIR/venv"
fi
info "Virtual environment ready ✓"

# --- Install Python dependencies ---
info "Installing Python dependencies (this may take a few minutes)..."
"$BACKEND_DIR/venv/bin/pip" install --upgrade pip -q
"$BACKEND_DIR/venv/bin/pip" install -r "$BACKEND_DIR/requirements.txt" -q
info "Python dependencies installed ✓"

# --- Check Node.js ---
if command -v node &>/dev/null; then
    NODE_VERSION=$(node --version | sed 's/v//' | cut -d. -f1)
    if [ "$NODE_VERSION" -lt 18 ]; then
        error "Node.js 18+ required. Found: $(node --version)"
    fi
    info "Node.js $(node --version) found ✓"
else
    error "Node.js not found. Install with: curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash - && sudo apt-get install -y nodejs"
fi

# --- Install Node dependencies ---
info "Installing frontend dependencies..."
cd "$FRONTEND_DIR" && npm install --silent
info "Frontend dependencies installed ✓"

# --- Setup .env ---
if [ ! -f "$PROJECT_DIR/.env" ]; then
    cp "$PROJECT_DIR/.env.example" "$PROJECT_DIR/.env"
    info ".env file created from .env.example"
    warn "Review and update .env before running in production!"
else
    info ".env already exists ✓"
fi

# --- Initialize database ---
info "Initializing database..."
cd "$BACKEND_DIR"
"$BACKEND_DIR/venv/bin/python" -c "
import asyncio
import sys
sys.path.insert(0, '.')
from app.database import init_db
from app import models
asyncio.run(init_db())
print('Database initialized!')
"
info "Database initialized ✓"

# --- Build frontend ---
info "Building frontend..."
cd "$FRONTEND_DIR" && npm run build
info "Frontend built ✓"

# --- Create logs directory ---
mkdir -p "$PROJECT_DIR/logs"

echo ""
echo "======================================"
echo -e "  ${GREEN}Setup concluído com sucesso!${NC}"
echo "======================================"
echo ""
echo "Para iniciar o serviço:"
echo "  ./manage.sh start"
echo ""
echo "Acesse em: http://localhost:8000"
echo "Login padrão: admin / admin"
echo ""
