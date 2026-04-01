from typing import Any, Dict
import pandas as pd
from loguru import logger
from ..base import BaseConnector


class MySQLConnector(BaseConnector):
    def connect(self) -> None:
        try:
            import pymysql
            cfg = self.config
            self._connection = pymysql.connect(
                host=cfg.get("host"),
                port=int(cfg.get("port", 3306)),
                user=cfg.get("username"),
                password=cfg.get("password"),
                database=cfg.get("database"),
                charset="utf8mb4",
            )
            logger.info(f"Connected to MySQL: {cfg.get('host')}")
        except Exception as e:
            logger.error(f"MySQL connection failed: {e}")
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
            limit = query_or_config.get("limit")
            query = f"SELECT * FROM `{table}`"
            if limit:
                query += f" LIMIT {limit}"
        return pd.read_sql(query, self._connection)

    def write_data(self, df: pd.DataFrame, config: Dict[str, Any]) -> Dict[str, Any]:
        if self._connection is None:
            self.connect()
        cfg = self.config
        table = config.get("table")
        mode = config.get("mode", "append")
        import sqlalchemy
        engine = sqlalchemy.create_engine(
            f"mysql+pymysql://{cfg.get('username')}:{cfg.get('password')}"
            f"@{cfg.get('host')}:{cfg.get('port', 3306)}/{cfg.get('database')}"
        )
        if_exists = "replace" if mode == "overwrite" else "append"
        df.to_sql(table, engine, if_exists=if_exists, index=False)
        return {"rows_written": len(df)}
