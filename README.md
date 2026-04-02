# Anthon Data Flow

**Plataforma enterprise de orquestração e pipelines de dados.**

Inspirada no Apache Airflow, Azure Data Factory e Databricks — tudo em um único serviço instalável em Linux, sem Docker.

---

## Visão Geral

| Módulo | Equivalente | Descrição |
|---|---|---|
| **DAGs** | Apache Airflow | Orquestração de tarefas com editor visual drag & drop |
| **Copy Data** | Azure Data Factory | Pipelines low-code de extração e ingestão |
| **Notebooks** | Databricks / Azure Synapse | Editor de células Python/Spark com output inline |
| **Python Files** | Azure Synapse | Editor de scripts Python com execução e log |
| **Conexões** | — | Gerenciamento centralizado de credenciais |
| **Spark Clusters** | Databricks / Synapse | Integração com Spark local, Databricks e Synapse |

---

## Requisitos do Sistema

| Dependência | Versão mínima | Instalação |
|---|---|---|
| Ubuntu / Debian Linux | 22.04+ | — |
| Python | 3.10+ | `sudo apt install python3 python3-venv python3-pip` |
| Node.js | 18+ | `curl -fsSL https://deb.nodesource.com/setup_20.x \| sudo -E bash - && sudo apt-get install -y nodejs` |
| make | qualquer | `sudo apt install make` |

---

## Instalação Rápida

```bash
# 1. Clone o repositório
git clone https://github.com/Lodbrockcraft/anthon_data_flow.git
cd anthon_data_flow

# 2. Instale tudo com um comando
make install

# 3. Inicie o serviço
make start

# 4. Acesse no navegador
# http://localhost:8000
# Login: admin / admin
```

---

## Comandos Make

```bash
make help              # Lista todos os comandos disponíveis
```

### Instalação

```bash
make install           # Instalação completa (backend + frontend + banco)
make install-backend   # Apenas dependências Python
make install-frontend  # Apenas dependências Node.js
make venv              # Cria apenas o ambiente virtual Python
make build             # Compila o frontend para produção
```

### Banco de Dados

```bash
make db-init           # Cria as tabelas no banco (SQLite por padrão)
make db-reset          # ⚠ Reseta o banco (APAGA TODOS OS DADOS)
```

### Serviço

```bash
make start             # Inicia o backend em produção (porta 8000)
make start-dev         # Inicia backend + frontend dev (portas 8000 + 3000)
make stop              # Para o serviço
make restart           # Reinicia o serviço
make status            # Mostra se o serviço está rodando
make logs              # Acompanha logs em tempo real
make logs-n            # Últimas 50 linhas de log
```

### Desenvolvimento

```bash
make run               # Roda backend com hot reload (desenvolvimento)
make dev-frontend      # Inicia frontend dev server (porta 3000)
make lint              # Verifica código Python com flake8
make format            # Formata código Python com black
```

### Limpeza

```bash
make clean             # Remove venv, node_modules, build, banco e logs
make clean-build       # Remove apenas o build do frontend
```

---

## Configuração (.env)

O arquivo `.env` é criado automaticamente em `make install` a partir do `.env.example`.

```env
# Banco de dados (padrão: SQLite local)
DATABASE_URL=sqlite+aiosqlite:///./anthon_data_flow.db

# Segurança — TROQUE em produção!
SECRET_KEY=anthon-data-flow-change-this-in-production
ACCESS_TOKEN_EXPIRE_MINUTES=1440

# Redis (necessário apenas para Celery — não obrigatório na v1)
REDIS_URL=redis://localhost:6379

# Spark
SPARK_MODE=local  # local | databricks | synapse

# Databricks (opcional)
DATABRICKS_HOST=https://adb-xxx.azuredatabricks.net
DATABRICKS_TOKEN=dapi...
DATABRICKS_CLUSTER_ID=0101-xxxxxx-xxxx

# Azure Synapse (opcional)
SYNAPSE_WORKSPACE_URL=https://xxx.dev.azuresynapse.net
SYNAPSE_SPARK_POOL=SparkPool01

LOG_LEVEL=INFO
```

---

## Estrutura do Projeto

```
anthon_data_flow/
│
├── backend/                        # API Python (FastAPI)
│   ├── app/
│   │   ├── main.py                 # Entrypoint FastAPI
│   │   ├── config.py               # Configurações via .env
│   │   ├── database.py             # SQLAlchemy async
│   │   │
│   │   ├── models/                 # Modelos do banco
│   │   │   ├── dag.py              # DAG, DAGRun, DAGTask
│   │   │   ├── pipeline.py         # Pipeline, PipelineRun
│   │   │   ├── notebook.py         # Notebook, NotebookRun
│   │   │   ├── python_file.py      # PythonFile, PythonFileRun
│   │   │   ├── connection.py       # Connection
│   │   │   ├── folder.py           # Folder (tree)
│   │   │   └── spark_cluster.py    # SparkCluster
│   │   │
│   │   ├── routers/                # Endpoints REST
│   │   │   ├── auth.py             # POST /auth/token
│   │   │   ├── dags.py             # CRUD + trigger + runs
│   │   │   ├── pipelines.py        # CRUD + run + preview
│   │   │   ├── notebooks.py        # CRUD + run-cell
│   │   │   ├── python_files.py     # CRUD + run
│   │   │   ├── connections.py      # CRUD + test
│   │   │   ├── folders.py          # CRUD (árvore)
│   │   │   ├── spark.py            # Clusters CRUD + start/stop
│   │   │   └── dashboard.py        # Stats + atividade recente
│   │   │
│   │   ├── services/               # Lógica de negócio
│   │   │   ├── scheduler.py        # APScheduler (cron DAGs)
│   │   │   ├── pipeline_executor.py # Extração + transformação + carga
│   │   │   ├── notebook_executor.py # Execução de células Python
│   │   │   └── spark_manager.py    # Gestão de sessões Spark
│   │   │
│   │   └── connectors/             # Conectores de dados
│   │       ├── base.py             # Classe abstrata BaseConnector
│   │       ├── sql/
│   │       │   ├── sqlserver.py    # pyodbc
│   │       │   ├── mysql.py        # pymysql
│   │       │   ├── oracle.py       # cx_Oracle
│   │       │   ├── postgresql.py   # psycopg2
│   │       │   ├── snowflake_conn.py
│   │       │   └── bigquery_conn.py
│   │       ├── storage/
│   │       │   ├── azure_blob.py   # azure-storage-blob
│   │       │   ├── s3.py           # boto3
│   │       │   └── gcs.py          # google-cloud-storage
│   │       ├── sharepoint.py       # Office365-REST-Python-Client
│   │       └── rest_api.py         # httpx (REST + paginação)
│   │
│   ├── static/                     # Build do frontend (gerado por make build)
│   ├── venv/                       # Ambiente virtual Python (gerado por make venv)
│   └── requirements.txt
│
├── frontend/                       # Interface (React + TypeScript + Tailwind)
│   ├── src/
│   │   ├── App.tsx                 # Rotas principais
│   │   ├── main.tsx                # Entrypoint React
│   │   ├── api/                    # Chamadas à API REST
│   │   ├── store/                  # Estado global (Zustand)
│   │   │   ├── authStore.ts        # Token JWT + usuário
│   │   │   └── themeStore.ts       # Tema dark/light
│   │   ├── components/
│   │   │   ├── Layout/             # Sidebar + Header
│   │   │   ├── DAGEditor/          # Editor visual ReactFlow
│   │   │   ├── PipelineBuilder/    # Wizard Copy Data
│   │   │   ├── NotebookEditor/     # Células de código
│   │   │   └── common/             # StatusBadge, FolderTree
│   │   └── pages/
│   │       ├── Dashboard.tsx       # Stats + atividade recente
│   │       ├── DAGs.tsx / DAGDetail.tsx
│   │       ├── Pipelines.tsx / PipelineDetail.tsx
│   │       ├── Notebooks.tsx / NotebookDetail.tsx
│   │       ├── PythonFiles.tsx / PythonFileDetail.tsx
│   │       ├── Connections.tsx
│   │       ├── SparkClusters.tsx
│   │       ├── Settings.tsx
│   │       └── Login.tsx
│   ├── package.json
│   ├── vite.config.ts              # Proxy /api → localhost:8000, build → ../backend/static
│   └── tailwind.config.js          # darkMode: 'class'
│
├── dags/                           # Pasta para arquivos de DAG (futuro)
├── pipelines/                      # Pasta para arquivos de pipeline (futuro)
├── notebooks/                      # Pasta para notebooks exportados
├── python_files/                   # Pasta para scripts Python
├── logs/                           # Logs do serviço
│
├── Makefile                        # Automação de tarefas
├── manage.sh                       # Script de gerenciamento do serviço
├── setup.sh                        # Script de instalação (alternativo ao make)
├── .env.example                    # Template de configuração
└── README.md                       # Esta documentação
```

---

## API REST

A documentação interativa da API está disponível em:

- **Swagger UI:** `http://localhost:8000/docs`
- **ReDoc:** `http://localhost:8000/redoc`

### Principais endpoints

| Método | Endpoint | Descrição |
|---|---|---|
| POST | `/api/v1/auth/token` | Login (retorna JWT) |
| GET | `/api/v1/dashboard/stats` | Estatísticas do dashboard |
| GET/POST | `/api/v1/dags` | Listar / criar DAGs |
| POST | `/api/v1/dags/{id}/trigger` | Executar DAG manualmente |
| GET | `/api/v1/dags/{id}/runs` | Histórico de execuções |
| GET/POST | `/api/v1/pipelines` | Listar / criar pipelines |
| POST | `/api/v1/pipelines/{id}/run` | Executar pipeline |
| POST | `/api/v1/pipelines/{id}/preview` | Prévia dos dados |
| GET/POST | `/api/v1/notebooks` | Listar / criar notebooks |
| POST | `/api/v1/notebooks/{id}/run-cell` | Executar célula individual |
| POST | `/api/v1/connections/{id}/test` | Testar conexão |
| POST | `/api/v1/spark/clusters/{id}/start` | Iniciar cluster Spark |

---

## Conectores Disponíveis

### Bancos de Dados SQL
| Conector | Driver Python | Parâmetros principais |
|---|---|---|
| SQL Server | `pyodbc` | host, port, database, username, password |
| MySQL | `pymysql` | host, port, database, username, password |
| Oracle | `cx_Oracle` | host, port, service_name, username, password |
| PostgreSQL | `psycopg2` | host, port, database, username, password |
| Snowflake | `snowflake-connector-python` | account, database, warehouse, role |
| BigQuery | `google-cloud-bigquery` | project_id, key_file_path |

### Storages
| Conector | Driver Python | Parâmetros principais |
|---|---|---|
| Azure Blob Storage | `azure-storage-blob` | connection_string ou account_name + account_key |
| AWS S3 | `boto3` | access_key_id, secret_access_key, region |
| Google Cloud Storage | `google-cloud-storage` | key_file_path ou ADC |

### Outros
| Conector | Driver Python | Parâmetros principais |
|---|---|---|
| SharePoint | `Office365-REST-Python-Client` | site_url, username/password ou client_id/secret |
| REST API | `httpx` | base_url, auth_type (none/bearer/api_key/basic) |
| SOAP API | `httpx` | base_url, headers customizados |

---

## Spark

### Cluster Local (PySpark)
```
Tipo: local
Master: local[*]        # usa todos os CPUs
Driver Memory: 2g
Executor Memory: 2g
```
Inicie pelo menu **Spark Clusters → Criar → Local → Start**.

### Databricks
```
Tipo: databricks
Host: https://adb-xxx.azuredatabricks.net
Token: dapi...
Cluster ID: 0101-xxxxxx-xxxx
```

### Azure Synapse
```
Tipo: synapse
Workspace URL: https://xxx.dev.azuresynapse.net
Spark Pool: SparkPool01
```

---

## Segurança em Produção

1. **Troque o SECRET_KEY** no `.env`:
   ```bash
   python3 -c "import secrets; print(secrets.token_hex(32))"
   ```

2. **Troque a senha padrão** — edite `backend/app/routers/auth.py`:
   ```python
   USERS_DB = {
       "admin": {
           "username": "admin",
           "hashed_password": pwd_context.hash("SUA_SENHA_FORTE"),
           "role": "admin",
       }
   }
   ```

3. **Use PostgreSQL em produção** — configure no `.env`:
   ```env
   DATABASE_URL=postgresql+asyncpg://user:senha@localhost/anthon_df
   ```

4. **Configure um reverse proxy** (nginx) na porta 80/443.

---

## Desenvolvimento

```bash
# Backend com hot reload
make run

# Frontend dev server (com proxy automático para /api)
make dev-frontend

# Formatar código
make format

# Verificar código
make lint
```

### Adicionando um novo conector

1. Crie o arquivo em `backend/app/connectors/<categoria>/<nome>.py`
2. Herde de `BaseConnector` e implemente `connect()`, `test_connection()`, `read_data()`, `write_data()`
3. Registre em `backend/app/connectors/__init__.py` na função `get_connector()`
4. Adicione o tipo no frontend em `frontend/src/pages/Connections.tsx` (array `CONN_TYPES`)

---

## Stack Tecnológica

### Backend
- **FastAPI** — API REST assíncrona
- **SQLAlchemy 2.0** — ORM com suporte async
- **SQLite** (dev) / **PostgreSQL** (prod)
- **APScheduler** — Scheduler de cron (DAGs)
- **PySpark** — Processamento Spark local
- **Databricks SDK** — Integração Databricks
- **Loguru** — Logging

### Frontend
- **React 18** + **TypeScript**
- **Tailwind CSS** — Estilização com dark mode
- **ReactFlow** — Editor visual de DAGs
- **Monaco Editor** — Editor de código (VS Code engine)
- **Zustand** — Estado global
- **TanStack Query** — Cache e sincronização de dados
- **Vite** — Build tool

---

## Licença

MIT © Anthon Data Flow
