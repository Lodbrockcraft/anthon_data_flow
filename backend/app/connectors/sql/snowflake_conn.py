from typing import Any, Dict
import pandas as pd
from loguru import logger
from ..base import BaseConnector


class SnowflakeConnector(BaseConnector):
    def connect(self) -> None:
        try:
            import snowflake.connector
            cfg = self.config
            self._connection = snowflake.connector.connect(
                user=cfg.get("username"),
                password=cfg.get("password"),
                account=cfg.get("host"),
                warehouse=cfg.get("extra_params", {}).get("warehouse"),
                database=cfg.get("database"),
                schema=cfg.get("extra_params", {}).get("schema", "PUBLIC"),
                role=cfg.get("extra_params", {}).get("role"),
            )
            logger.info(f"Connected to Snowflake: {cfg.get('host')}")
        except Exception as e:
            logger.error(f"Snowflake connection failed: {e}")
            raise

    def test_connection(self) -> Dict[str, Any]:
        try:
            self.connect()
            cursor = self._connection.cursor()
            cursor.execute("SELECT CURRENT_VERSION()")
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
            schema = query_or_config.get("schema", "PUBLIC")
            limit = query_or_config.get("limit")
            query = f'SELECT * FROM "{schema}"."{table}"'
            if limit:
                query += f" LIMIT {limit}"
        cursor = self._connection.cursor()
        cursor.execute(query)
        df = cursor.fetch_pandas_all()
        return df

    def write_data(self, df: pd.DataFrame, config: Dict[str, Any]) -> Dict[str, Any]:
        if self._connection is None:
            self.connect()
        from snowflake.connector.pandas_tools import write_pandas
        table = config.get("table")
        schema = config.get("schema", "PUBLIC")
        mode = config.get("mode", "append")
        overwrite = mode == "overwrite"
        success, nchunks, nrows, output = write_pandas(
            self._connection, df, table, schema=schema, overwrite=overwrite, auto_create_table=True
        )
        return {"rows_written": nrows}
