#!/usr/bin/env bash

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BACKEND_DIR="$PROJECT_DIR/backend"
FRONTEND_DIR="$PROJECT_DIR/frontend"
PID_FILE="$PROJECT_DIR/.adf.pid"
FRONTEND_PID_FILE="$PROJECT_DIR/.adf-frontend.pid"
LOG_FILE="$PROJECT_DIR/logs/anthon_data_flow.log"

GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
BLUE='\033[0;34m'
NC='\033[0m'

info()  { echo -e "${GREEN}[ADF]${NC} $1"; }
warn()  { echo -e "${YELLOW}[ADF]${NC} $1"; }
error() { echo -e "${RED}[ADF]${NC} $1"; }

usage() {
    echo ""
    echo -e "${BLUE}Anthon Data Flow - Gerenciador de Serviço${NC}"
    echo ""
    echo "Uso: $0 <comando>"
    echo ""
    echo "Comandos:"
    echo "  start           Inicia o backend (API + scheduler)"
    echo "  start --dev     Inicia backend + frontend dev server"
    echo "  stop            Para todos os serviços"
    echo "  restart         Para e reinicia os serviços"
    echo "  status          Mostra status dos serviços"
    echo "  logs            Exibe logs em tempo real"
    echo "  build-frontend  Reconstrói o frontend"
    echo "  setup           Executa o script de instalação"
    echo ""
}

start_backend() {
    if [ -f "$PID_FILE" ] && kill -0 "$(cat $PID_FILE)" 2>/dev/null; then
        warn "Backend já está rodando (PID: $(cat $PID_FILE))"
        return
    fi
    info "Iniciando backend Anthon Data Flow..."
    mkdir -p "$PROJECT_DIR/logs"
    cd "$BACKEND_DIR"
    nohup "$BACKEND_DIR/venv/bin/uvicorn" app.main:app \
        --host 0.0.0.0 \
        --port 8000 \
        --workers 1 \
        --log-level info \
        >> "$LOG_FILE" 2>&1 &
    echo $! > "$PID_FILE"
    sleep 2
    if kill -0 "$(cat $PID_FILE)" 2>/dev/null; then
        info "Backend iniciado (PID: $(cat $PID_FILE))"
        info "API disponível em: http://localhost:8000"
        info "Docs em: http://localhost:8000/docs"
    else
        error "Falha ao iniciar backend. Verifique os logs: $LOG_FILE"
    fi
}

start_frontend_dev() {
    if [ -f "$FRONTEND_PID_FILE" ] && kill -0 "$(cat $FRONTEND_PID_FILE)" 2>/dev/null; then
        warn "Frontend dev server já está rodando (PID: $(cat $FRONTEND_PID_FILE))"
        return
    fi
    info "Iniciando frontend dev server..."
    cd "$FRONTEND_DIR"
    nohup npm run dev >> "$PROJECT_DIR/logs/frontend.log" 2>&1 &
    echo $! > "$FRONTEND_PID_FILE"
    sleep 2
    info "Frontend dev server iniciado em: http://localhost:3000"
}

stop_service() {
    if [ -f "$PID_FILE" ]; then
        PID=$(cat "$PID_FILE")
        if kill -0 "$PID" 2>/dev/null; then
            kill "$PID"
            rm -f "$PID_FILE"
            info "Backend parado (PID: $PID)"
        else
            warn "Backend não estava rodando"
            rm -f "$PID_FILE"
        fi
    else
        warn "Arquivo PID não encontrado"
    fi
    if [ -f "$FRONTEND_PID_FILE" ]; then
        PID=$(cat "$FRONTEND_PID_FILE")
        if kill -0 "$PID" 2>/dev/null; then
            kill "$PID"
            rm -f "$FRONTEND_PID_FILE"
            info "Frontend dev server parado (PID: $PID)"
        fi
    fi
}

show_status() {
    echo ""
    echo -e "${BLUE}Anthon Data Flow - Status${NC}"
    echo "----------------------------"
    if [ -f "$PID_FILE" ] && kill -0 "$(cat $PID_FILE)" 2>/dev/null; then
        echo -e "Backend:  ${GREEN}RODANDO${NC} (PID: $(cat $PID_FILE)) → http://localhost:8000"
    else
        echo -e "Backend:  ${RED}PARADO${NC}"
    fi
    if [ -f "$FRONTEND_PID_FILE" ] && kill -0 "$(cat $FRONTEND_PID_FILE)" 2>/dev/null; then
        echo -e "Frontend: ${GREEN}RODANDO${NC} (dev, PID: $(cat $FRONTEND_PID_FILE)) → http://localhost:3000"
    else
        echo -e "Frontend: ${YELLOW}Servido pelo backend${NC} → http://localhost:8000"
    fi
    echo ""
}

case "${1:-}" in
    start)
        start_backend
        if [ "${2:-}" = "--dev" ]; then
            start_frontend_dev
        fi
        show_status
        ;;
    stop)
        stop_service
        ;;
    restart)
        stop_service
        sleep 1
        start_backend
        if [ "${2:-}" = "--dev" ]; then
            start_frontend_dev
        fi
        show_status
        ;;
    status)
        show_status
        ;;
    logs)
        tail -f "$LOG_FILE"
        ;;
    build-frontend)
        info "Construindo frontend..."
        cd "$FRONTEND_DIR" && npm run build
        info "Frontend construído! Reiniciando backend..."
        stop_service
        sleep 1
        start_backend
        ;;
    setup)
        bash "$PROJECT_DIR/setup.sh"
        ;;
    *)
        usage
        ;;
esac
