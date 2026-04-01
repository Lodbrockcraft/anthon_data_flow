from typing import Any, Dict
import pandas as pd
from loguru import logger
from ..base import BaseConnector


class PostgreSQLConnector(BaseConnector):
    def connect(self) -> None:
        try:
            import psycopg2
            cfg = self.config
            self._connection = psycopg2.connect(
                host=cfg.get("host"),
                port=int(cfg.get("port", 5432)),
                user=cfg.get("username"),
                password=cfg.get("password"),
                dbname=cfg.get("database"),
            )
            logger.info(f"Connected to PostgreSQL: {cfg.get('host')}")
        except Exception as e:
            logger.error(f"PostgreSQL connection failed: {e}")
            raise

    def test_connection(self) -> Dict[str, Any]:
        try:
            self.connect()
            cursor = self._connection.cursor()
            cursor.execute("SELECT 1")
            self.disconnect()
            return {"success": True, "message": "Connection successful"}
        except Exception as e:
            return {"success": False, "message": str(e)}

    def read_data(self, query_or_config: Dict[str, Any]) -> pd.DataFrame:
        if self._connection is None:
            self.connect()
        query = query_or_config.get("query")
        if not query:
            table = query_or_config.get("table")
            schema = query_or_config.get("schema", "public")
            limit = query_or_config.get("limit")
            query = f'SELECT * FROM "{schema}"."{table}"'
            if limit:
                query += f" LIMIT {limit}"
        return pd.read_sql(query, self._connection)

    def write_data(self, df: pd.DataFrame, config: Dict[str, Any]) -> Dict[str, Any]:
        if self._connection is None:
            self.connect()
        cfg = self.config
        table = config.get("table")
        schema = config.get("schema", "public")
        mode = config.get("mode", "append")
        import sqlalchemy
        engine = sqlalchemy.create_engine(
            f"postgresql+psycopg2://{cfg.get('username')}:{cfg.get('password')}"
            f"@{cfg.get('host')}:{cfg.get('port', 5432)}/{cfg.get('database')}"
        )
        if_exists = "replace" if mode == "overwrite" else "append"
        df.to_sql(table, engine, schema=schema, if_exists=if_exists, index=False)
        return {"rows_written": len(df)}
