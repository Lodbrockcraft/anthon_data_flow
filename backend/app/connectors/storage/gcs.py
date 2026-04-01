from typing import Any, Dict, List
import io
import pandas as pd
from loguru import logger
from ..base import BaseConnector


class GCSConnector(BaseConnector):
    def connect(self) -> None:
        try:
            from google.cloud import storage
            from google.oauth2 import service_account
            cfg = self.config
            extra = cfg.get("extra_params", {})
            key_path = extra.get("key_file_path")
            if key_path:
                credentials = service_account.Credentials.from_service_account_file(key_path)
                self._connection = storage.Client(credentials=credentials)
            else:
                self._connection = storage.Client()
            logger.info("Connected to Google Cloud Storage")
        except Exception as e:
            logger.error(f"GCS connection failed: {e}")
            raise

    def test_connection(self) -> Dict[str, Any]:
        try:
            self.connect()
            list(self._connection.list_buckets(max_results=1))
            return {"success": True, "message": "Connection successful"}
        except Exception as e:
            return {"success": False, "message": str(e)}

    def list_buckets(self) -> List[str]:
        if self._connection is None:
            self.connect()
        return [b.name for b in self._connection.list_buckets()]

    def list_blobs(self, bucket: str, prefix: str = "") -> List[str]:
        if self._connection is None:
            self.connect()
        return [b.name for b in self._connection.list_blobs(bucket, prefix=prefix)]

    def read_data(self, query_or_config: Dict[str, Any]) -> pd.DataFrame:
        if self._connection is None:
            self.connect()
        bucket_name = query_or_config.get("bucket")
        blob_path = query_or_config.get("blob_path") or query_or_config.get("file_path")
        file_format = query_or_config.get("format", "csv").lower()
        bucket = self._connection.bucket(bucket_name)
        blob = bucket.blob(blob_path)
        data = blob.download_as_bytes()
        return self._parse_data(data, file_format, query_or_config)

    def _parse_data(self, data: bytes, file_format: str, config: Dict) -> pd.DataFrame:
        if file_format == "csv":
            return pd.read_csv(io.BytesIO(data), sep=config.get("delimiter", ","))
        elif file_format in ("xlsx", "excel"):
            return pd.read_excel(io.BytesIO(data), sheet_name=config.get("sheet_name", 0))
        elif file_format == "json":
            return pd.read_json(io.BytesIO(data))
        elif file_format == "parquet":
            return pd.read_parquet(io.BytesIO(data))
        else:
            return pd.read_csv(io.BytesIO(data))

    def write_data(self, df: pd.DataFrame, config: Dict[str, Any]) -> Dict[str, Any]:
        if self._connection is None:
            self.connect()
        bucket_name = config.get("bucket")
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
        bucket = self._connection.bucket(bucket_name)
        blob = bucket.blob(blob_path)
        blob.upload_from_file(buffer)
        return {"rows_written": len(df)}
