from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from pathlib import Path
from loguru import logger
import sys

from .database import init_db
from .services.scheduler import start_scheduler, load_all_dags
from .routers import auth, folders, connections, dags, pipelines, notebooks, python_files, spark, dashboard

# Configure loguru
logger.remove()
logger.add(sys.stderr, level="INFO", format="<green>{time:YYYY-MM-DD HH:mm:ss}</green> | <level>{level}</level> | {message}")
logger.add("logs/anthon_data_flow.log", rotation="10 MB", retention="7 days", level="DEBUG")


@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Starting Anthon Data Flow...")
    await init_db()
    start_scheduler()
    await load_all_dags()
    logger.info("Anthon Data Flow is ready!")
    yield
    logger.info("Shutting down Anthon Data Flow...")


app = FastAPI(
    title="Anthon Data Flow",
    description="Enterprise Data Pipeline Orchestration Platform",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# API routes
api_prefix = "/api/v1"
app.include_router(auth.router, prefix=api_prefix)
app.include_router(folders.router, prefix=api_prefix)
app.include_router(connections.router, prefix=api_prefix)
app.include_router(dags.router, prefix=api_prefix)
app.include_router(pipelines.router, prefix=api_prefix)
app.include_router(notebooks.router, prefix=api_prefix)
app.include_router(python_files.router, prefix=api_prefix)
app.include_router(spark.router, prefix=api_prefix)
app.include_router(dashboard.router, prefix=api_prefix)


@app.get("/api/v1/health")
async def health():
    return {"status": "ok", "service": "Anthon Data Flow"}


# Serve frontend static files (built React app)
static_dir = Path(__file__).parent.parent / "static"
if static_dir.exists():
    app.mount("/assets", StaticFiles(directory=str(static_dir / "assets")), name="assets")

    @app.get("/{full_path:path}")
    async def serve_spa(full_path: str):
        index = static_dir / "index.html"
        if index.exists():
            return FileResponse(str(index))
        return {"message": "Frontend not built. Run: cd frontend && npm run build"}
