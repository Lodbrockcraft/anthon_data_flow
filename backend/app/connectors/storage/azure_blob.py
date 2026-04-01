from typing import Any, Dict, List
import io
import pandas as pd
from loguru import logger
from ..base import BaseConnector


class AzureBlobConnector(BaseConnector):
    def connect(self) -> None:
        try:
            from azure.storage.blob import BlobServiceClient
            cfg = self.config
            extra = cfg.get("extra_params", {})
            conn_str = extra.get("connection_string")
            account_name = cfg.get("host") or extra.get("account_name")
            account_key = cfg.get("password") or extra.get("account_key")
            sas_token = extra.get("sas_token")
            if conn_str:
                self._connection = BlobServiceClient.from_connection_string(conn_str)
            elif sas_token:
                self._connection = BlobServiceClient(
                    account_url=f"https://{account_name}.blob.core.windows.net",
                    credential=sas_token,
                )
            else:
                self._connection = BlobServiceClient(
                    account_url=f"https://{account_name}.blob.core.windows.net",
                    credential=account_key,
                )
            logger.info(f"Connected to Azure Blob Storage: {account_name}")
        except Exception as e:
            logger.error(f"Azure Blob connection failed: {e}")
            raise

    def test_connection(self) -> Dict[str, Any]:
        try:
            self.connect()
            list(self._connection.list_containers(max_results=1))
            return {"success": True, "message": "Connection successful"}
        except Exception as e:
            return {"success": False, "message": str(e)}

    def list_containers(self) -> List[str]:
        if self._connection is None:
            self.connect()
        return [c["name"] for c in self._connection.list_containers()]

    def list_blobs(self, container: str, prefix: str = "") -> List[str]:
        if self._connection is None:
            self.connect()
        container_client = self._connection.get_container_client(container)
        return [b.name for b in container_client.list_blobs(name_starts_with=prefix)]

    def read_data(self, query_or_config: Dict[str, Any]) -> pd.DataFrame:
        if self._connection is None:
            self.connect()
        container = query_or_config.get("container")
        blob_path = query_or_config.get("blob_path") or query_or_config.get("file_path")
        file_format = query_or_config.get("format", "csv").lower()
        blob_client = self._connection.get_blob_client(container=container, blob=blob_path)
        data = blob_client.download_blob().readall()
        return self._parse_data(data, file_format, query_or_config)

    def _parse_data(self, data: bytes, file_format: str, config: Dict) -> pd.DataFrame:
        if file_format == "csv":
            sep = config.get("delimiter", ",")
            encoding = config.get("encoding", "utf-8")
            return pd.read_csv(io.BytesIO(data), sep=sep, encoding=encoding)
        elif file_format in ("xlsx", "excel"):
            sheet = config.get("sheet_name", 0)
            return pd.read_excel(io.BytesIO(data), sheet_name=sheet)
        elif file_format == "json":
            orient = config.get("orient", None)
            return pd.read_json(io.BytesIO(data), orient=orient)
        elif file_format == "parquet":
            return pd.read_parquet(io.BytesIO(data))
        else:
            return pd.read_csv(io.BytesIO(data))

    def write_data(self, df: pd.DataFrame, config: Dict[str, Any]) -> Dict[str, Any]:
        if self._connection is None:
            self.connect()
        container = config.get("container")
        blob_path = config.get("blob_path") or config.get("file_path")
        file_format = config.get("format", "csv").lower()
        buffer = io.BytesIO()
        if file_format == "csv":
            df.to_csv(buffer, index=False)
        elif file_format in ("xlsx", "excel"):
            df.to_excel(buffer, index=False)
        elif file_format == "json":
            df.to_json(buffer, orient="records")
        elif file_format == "parquet":
            df.to_parquet(buffer, index=False)
        buffer.seek(0)
        blob_client = self._connection.get_blob_client(container=container, blob=blob_path)
        blob_client.upload_blob(buffer, overwrite=True)
        return {"rows_written": len(df)}
