from typing import Any, Dict
import pandas as pd
from loguru import logger
from ..base import BaseConnector


class OracleConnector(BaseConnector):
    def connect(self) -> None:
        try:
            import cx_Oracle
            cfg = self.config
            dsn = cx_Oracle.makedsn(
                cfg.get("host"),
                int(cfg.get("port", 1521)),
                service_name=cfg.get("database"),
            )
            self._connection = cx_Oracle.connect(
                user=cfg.get("username"),
                password=cfg.get("password"),
                dsn=dsn,
            )
            logger.info(f"Connected to Oracle: {cfg.get('host')}")
        except Exception as e:
            logger.error(f"Oracle connection failed: {e}")
            raise

    def test_connection(self) -> Dict[str, Any]:
        try:
            self.connect()
            cursor = self._connection.cursor()
            cursor.execute("SELECT 1 FROM DUAL")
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
            schema = query_or_config.get("schema", "")
            limit = query_or_config.get("limit")
            full_table = f"{schema}.{table}" if schema else table
            query = f"SELECT * FROM {full_table}"
            if limit:
                query = f"SELECT * FROM {full_table} WHERE ROWNUM <= {limit}"
        return pd.read_sql(query, self._connection)

    def write_data(self, df: pd.DataFrame, config: Dict[str, Any]) -> Dict[str, Any]:
        if self._connection is None:
            self.connect()
        cfg = self.config
        table = config.get("table")
        schema = config.get("schema", cfg.get("username", "").upper())
        mode = config.get("mode", "append")
        import sqlalchemy
        engine = sqlalchemy.create_engine(
            f"oracle+cx_oracle://{cfg.get('username')}:{cfg.get('password')}"
            f"@{cfg.get('host')}:{cfg.get('port', 1521)}/?service_name={cfg.get('database')}"
        )
        if_exists = "replace" if mode == "overwrite" else "append"
        df.to_sql(table, engine, schema=schema, if_exists=if_exists, index=False)
        return {"rows_written": len(df)}
