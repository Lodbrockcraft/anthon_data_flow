from typing import Any, Dict
import pandas as pd
from loguru import logger
from ..base import BaseConnector


class SQLServerConnector(BaseConnector):
    def connect(self) -> None:
        try:
            import pyodbc
            cfg = self.config
            driver = cfg.get("driver", "ODBC Driver 18 for SQL Server")
            conn_str = (
                f"DRIVER={{{driver}}};"
                f"SERVER={cfg.get('host')},{cfg.get('port', 1433)};"
                f"DATABASE={cfg.get('database')};"
                f"UID={cfg.get('username')};"
                f"PWD={cfg.get('password')};"
                f"TrustServerCertificate={'yes' if cfg.get('trust_cert', True) else 'no'};"
            )
            self._connection = pyodbc.connect(conn_str)
            logger.info(f"Connected to SQL Server: {cfg.get('host')}")
        except Exception as e:
            logger.error(f"SQL Server connection failed: {e}")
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
            schema = query_or_config.get("schema", "dbo")
            limit = query_or_config.get("limit")
            query = f"SELECT * FROM [{schema}].[{table}]"
            if limit:
                query = f"SELECT TOP {limit} * FROM [{schema}].[{table}]"
        return pd.read_sql(query, self._connection)

    def write_data(self, df: pd.DataFrame, config: Dict[str, Any]) -> Dict[str, Any]:
        if self._connection is None:
            self.connect()
        table = config.get("table")
        schema = config.get("schema", "dbo")
        mode = config.get("mode", "append")  # append/overwrite/upsert
        import sqlalchemy
        engine = sqlalchemy.create_engine(
            f"mssql+pyodbc:///?odbc_connect={self._get_conn_str()}",
            fast_executemany=True,
        )
        if_exists = "replace" if mode == "overwrite" else "append"
        df.to_sql(table, engine, schema=schema, if_exists=if_exists, index=False)
        return {"rows_written": len(df)}

    def _get_conn_str(self) -> str:
        cfg = self.config
        driver = cfg.get("driver", "ODBC Driver 18 for SQL Server")
        return (
            f"DRIVER={{{driver}}};"
            f"SERVER={cfg.get('host')},{cfg.get('port', 1433)};"
            f"DATABASE={cfg.get('database')};"
            f"UID={cfg.get('username')};"
            f"PWD={cfg.get('password')};"
            f"TrustServerCertificate=yes;"
        )
