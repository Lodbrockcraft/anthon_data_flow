from typing import Any, Dict
import pandas as pd
from loguru import logger
from ..base import BaseConnector


class BigQueryConnector(BaseConnector):
    def connect(self) -> None:
        try:
            from google.cloud import bigquery
            from google.oauth2 import service_account
            cfg = self.config
            extra = cfg.get("extra_params", {})
            project = extra.get("project_id") or cfg.get("database")
            key_path = extra.get("key_file_path")
            if key_path:
                credentials = service_account.Credentials.from_service_account_file(
                    key_path,
                    scopes=["https://www.googleapis.com/auth/cloud-platform"],
                )
                self._connection = bigquery.Client(project=project, credentials=credentials)
            else:
                self._connection = bigquery.Client(project=project)
            logger.info(f"Connected to BigQuery project: {project}")
        except Exception as e:
            logger.error(f"BigQuery connection failed: {e}")
            raise

    def test_connection(self) -> Dict[str, Any]:
        try:
            self.connect()
            list(self._connection.list_datasets())
            return {"success": True, "message": "Connection successful"}
        except Exception as e:
            return {"success": False, "message": str(e)}

    def read_data(self, query_or_config: Dict[str, Any]) -> pd.DataFrame:
        if self._connection is None:
            self.connect()
        query = query_or_config.get("query")
        if not query:
            dataset = query_or_config.get("dataset") or query_or_config.get("schema")
            table = query_or_config.get("table")
            project = self.config.get("extra_params", {}).get("project_id")
            full_table = f"`{project}.{dataset}.{table}`" if project else f"`{dataset}.{table}`"
            limit = query_or_config.get("limit")
            query = f"SELECT * FROM {full_table}"
            if limit:
                query += f" LIMIT {limit}"
        df = self._connection.query(query).to_dataframe()
        return df

    def write_data(self, df: pd.DataFrame, config: Dict[str, Any]) -> Dict[str, Any]:
        if self._connection is None:
            self.connect()
        from google.cloud.bigquery import LoadJobConfig, WriteDisposition
        dataset = config.get("dataset") or config.get("schema")
        table = config.get("table")
        project = self.config.get("extra_params", {}).get("project_id")
        table_ref = f"{project}.{dataset}.{table}" if project else f"{dataset}.{table}"
        mode = config.get("mode", "append")
        job_config = LoadJobConfig()
        job_config.write_disposition = (
            WriteDisposition.WRITE_TRUNCATE if mode == "overwrite" else WriteDisposition.WRITE_APPEND
        )
        job = self._connection.load_table_from_dataframe(df, table_ref, job_config=job_config)
        job.result()
        return {"rows_written": len(df)}
