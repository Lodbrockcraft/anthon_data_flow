from pydantic_settings import BaseSettings
from typing import Optional
import os


class Settings(BaseSettings):
    # Database
    DATABASE_URL: str = "sqlite+aiosqlite:///./anthon_data_flow.db"

    # Security
    SECRET_KEY: str = "anthon-data-flow-secret-key-change-in-production"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24  # 24 hours

    # Redis
    REDIS_URL: str = "redis://localhost:6379"

    # Spark
    SPARK_MODE: str = "local"  # local / databricks / synapse

    # Databricks
    DATABRICKS_HOST: Optional[str] = None
    DATABRICKS_TOKEN: Optional[str] = None
    DATABRICKS_CLUSTER_ID: Optional[str] = None

    # Azure Synapse
    SYNAPSE_WORKSPACE_URL: Optional[str] = None
    SYNAPSE_SPARK_POOL: Optional[str] = None

    # Logging
    LOG_LEVEL: str = "INFO"

    # Folder paths
    DAGS_FOLDER: str = "./dags"
    PIPELINES_FOLDER: str = "./pipelines"
    NOTEBOOKS_FOLDER: str = "./notebooks"
    PYTHON_FILES_FOLDER: str = "./python_files"

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"
        extra = "ignore"


settings = Settings()
