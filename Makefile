.PHONY: help install install-backend install-frontend build dev start stop restart status logs clean db-init

PYTHON     := python3
VENV       := backend/venv
PIP        := $(VENV)/bin/pip
PYTHON_V   := $(VENV)/bin/python
UVICORN    := $(VENV)/bin/uvicorn
NODE       := node
NPM        := npm
PROJECT    := anthon_data_flow
PID_FILE   := .adf.pid
LOG_FILE   := logs/$(PROJECT).log

GREEN  := \033[0;32m
YELLOW := \033[1;33m
BLUE   := \033[0;34m
NC     := \033[0m

help: ## Mostra esta mensagem de ajuda
	@echo ""
	@echo "$(BLUE)╔══════════════════════════════════════╗$(NC)"
	@echo "$(BLUE)║       Anthon Data Flow - Makefile    ║$(NC)"
	@echo "$(BLUE)╚══════════════════════════════════════╝$(NC)"
	@echo ""
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | \
		awk 'BEGIN {FS = ":.*?## "}; {printf "  $(GREEN)%-22s$(NC) %s\n", $$1, $$2}'
	@echo ""

# ─── Instalação ───────────────────────────────────────────────────────────────

install: check-deps install-backend install-frontend db-init build ## Instalação completa (backend + frontend + banco)
	@echo ""
	@echo "$(GREEN)✓ Instalação concluída!$(NC)"
	@echo "  Execute: make start"
	@echo "  Acesse:  http://localhost:8000"
	@echo ""

install-backend: check-python venv ## Cria venv e instala dependências Python
	@echo "$(GREEN)→ Instalando dependências Python...$(NC)"
	@$(PIP) install --upgrade pip -q
	@$(PIP) install -r backend/requirements.txt -q
	@echo "$(GREEN)✓ Dependências Python instaladas$(NC)"
	@if [ ! -f .env ]; then cp .env.example .env; echo "$(YELLOW)⚠  Arquivo .env criado a partir de .env.example$(NC)"; fi

install-frontend: check-node ## Instala dependências Node.js
	@echo "$(GREEN)→ Instalando dependências frontend...$(NC)"
	@cd frontend && $(NPM) install --silent
	@echo "$(GREEN)✓ Dependências frontend instaladas$(NC)"

venv: ## Cria o ambiente virtual Python
	@if [ ! -d "$(VENV)" ]; then \
		echo "$(GREEN)→ Criando ambiente virtual Python...$(NC)"; \
		$(PYTHON) -m venv $(VENV); \
		echo "$(GREEN)✓ Ambiente virtual criado em $(VENV)$(NC)"; \
	else \
		echo "$(YELLOW)⚠  Ambiente virtual já existe$(NC)"; \
	fi

# ─── Banco de Dados ───────────────────────────────────────────────────────────

db-init: ## Inicializa o banco de dados (cria tabelas)
	@echo "$(GREEN)→ Inicializando banco de dados...$(NC)"
	@mkdir -p logs
	@cd backend && ../$(PYTHON_V) -c "\
import asyncio, sys; sys.path.insert(0, '.'); \
from app.database import init_db; \
from app import models; \
asyncio.run(init_db()); \
print('Banco de dados pronto!')"
	@echo "$(GREEN)✓ Banco de dados inicializado$(NC)"

db-reset: ## Reseta o banco de dados (APAGA TODOS OS DADOS)
	@echo "$(YELLOW)⚠  Resetando banco de dados...$(NC)"
	@rm -f backend/anthon_data_flow.db
	@$(MAKE) db-init
	@echo "$(GREEN)✓ Banco de dados resetado$(NC)"

# ─── Frontend ─────────────────────────────────────────────────────────────────

build: ## Compila o frontend para produção
	@echo "$(GREEN)→ Compilando frontend...$(NC)"
	@cd frontend && $(NPM) run build
	@echo "$(GREEN)✓ Frontend compilado em backend/static/$(NC)"

dev-frontend: ## Inicia o servidor de desenvolvimento frontend (porta 3000)
	@echo "$(GREEN)→ Iniciando frontend dev server...$(NC)"
	@cd frontend && $(NPM) run dev

# ─── Serviço ──────────────────────────────────────────────────────────────────

start: ## Inicia o backend em modo produção (porta 8000)
	@echo "$(GREEN)→ Iniciando Anthon Data Flow...$(NC)"
	@mkdir -p logs
	@if [ -f "$(PID_FILE)" ] && kill -0 $$(cat $(PID_FILE)) 2>/dev/null; then \
		echo "$(YELLOW)⚠  Serviço já está rodando (PID: $$(cat $(PID_FILE)))$(NC)"; \
	else \
		cd backend && nohup ../$(UVICORN) app.main:app \
			--host 0.0.0.0 --port 8000 --workers 1 \
			>> ../$(LOG_FILE) 2>&1 & echo $$! > ../$(PID_FILE); \
		sleep 2; \
		if kill -0 $$(cat ../$(PID_FILE)) 2>/dev/null; then \
			echo "$(GREEN)✓ Serviço iniciado (PID: $$(cat $(PID_FILE)))$(NC)"; \
			echo "  API:   http://localhost:8000"; \
			echo "  Docs:  http://localhost:8000/docs"; \
		else \
			echo "$(YELLOW)✗ Falha ao iniciar. Verifique: make logs$(NC)"; \
		fi; \
	fi

start-dev: ## Inicia backend + frontend dev (2 processos)
	@$(MAKE) start
	@$(MAKE) dev-frontend

stop: ## Para o serviço
	@if [ -f "$(PID_FILE)" ] && kill -0 $$(cat $(PID_FILE)) 2>/dev/null; then \
		kill $$(cat $(PID_FILE)) && rm -f $(PID_FILE); \
		echo "$(GREEN)✓ Serviço parado$(NC)"; \
	else \
		echo "$(YELLOW)⚠  Serviço não está rodando$(NC)"; \
		rm -f $(PID_FILE); \
	fi

restart: stop ## Para e reinicia o serviço
	@sleep 1
	@$(MAKE) start

status: ## Mostra status do serviço
	@echo ""
	@if [ -f "$(PID_FILE)" ] && kill -0 $$(cat $(PID_FILE)) 2>/dev/null; then \
		echo "  Backend: $(GREEN)RODANDO$(NC) (PID: $$(cat $(PID_FILE))) → http://localhost:8000"; \
	else \
		echo "  Backend: $(YELLOW)PARADO$(NC)"; \
	fi
	@echo ""

logs: ## Exibe logs em tempo real
	@tail -f $(LOG_FILE)

logs-n: ## Exibe as últimas 50 linhas de log
	@tail -n 50 $(LOG_FILE)

# ─── Desenvolvimento ──────────────────────────────────────────────────────────

run: ## Roda o backend direto no terminal (modo desenvolvimento, com reload)
	@cd backend && ../$(UVICORN) app.main:app --reload --host 0.0.0.0 --port 8000 --log-level debug

lint: ## Verifica código Python com flake8
	@$(VENV)/bin/pip install flake8 -q
	@$(VENV)/bin/flake8 backend/app --max-line-length=120 --ignore=E501,W503 || true

format: ## Formata código Python com black
	@$(VENV)/bin/pip install black -q
	@$(VENV)/bin/black backend/app --line-length 120

# ─── Limpeza ──────────────────────────────────────────────────────────────────

clean: ## Remove arquivos gerados (venv, node_modules, build, db, logs)
	@echo "$(YELLOW)→ Limpando arquivos gerados...$(NC)"
	@rm -rf $(VENV)
	@rm -rf frontend/node_modules
	@rm -rf backend/static
	@rm -f backend/anthon_data_flow.db
	@rm -f $(PID_FILE)
	@rm -f logs/*.log
	@echo "$(GREEN)✓ Limpeza concluída$(NC)"

clean-build: ## Remove apenas o build do frontend
	@rm -rf backend/static
	@echo "$(GREEN)✓ Build removido$(NC)"

# ─── Verificações ─────────────────────────────────────────────────────────────

check-deps: check-python check-node ## Verifica todas as dependências do sistema

check-python: ## Verifica versão do Python (mínimo 3.10)
	@$(PYTHON) -c "import sys; v=sys.version_info; \
		exit(0) if (v.major==3 and v.minor>=10) else exit(1)" || \
		(echo "$(YELLOW)✗ Python 3.10+ necessário. Instalado: $$($(PYTHON) --version)$(NC)" && exit 1)
	@echo "$(GREEN)✓ Python $$($(PYTHON) --version | cut -d' ' -f2)$(NC)"

check-node: ## Verifica versão do Node.js (mínimo 18)
	@$(NODE) -e "const v=parseInt(process.version.slice(1)); \
		if(v<18){process.stderr.write('Node 18+ necessário\n');process.exit(1)}" || \
		(echo "$(YELLOW)✗ Node.js 18+ necessário. Instalado: $$($(NODE) --version)$(NC)" && exit 1)
	@echo "$(GREEN)✓ Node.js $$($(NODE) --version)$(NC)"
