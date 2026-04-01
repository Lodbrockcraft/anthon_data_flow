from typing import Any, Dict, List
import io
import pandas as pd
from loguru import logger
from ..base import BaseConnector


class S3Connector(BaseConnector):
    def connect(self) -> None:
        try:
            import boto3
            cfg = self.config
            extra = cfg.get("extra_params", {})
            self._connection = boto3.client(
                "s3",
                aws_access_key_id=cfg.get("username") or extra.get("access_key_id"),
                aws_secret_access_key=cfg.get("password") or extra.get("secret_access_key"),
                region_name=extra.get("region", "us-east-1"),
                endpoint_url=extra.get("endpoint_url"),
            )
            logger.info("Connected to AWS S3")
        except Exception as e:
            logger.error(f"S3 connection failed: {e}")
            raise

    def test_connection(self) -> Dict[str, Any]:
        try:
            self.connect()
            self._connection.list_buckets()
            return {"success": True, "message": "Connection successful"}
        except Exception as e:
            return {"success": False, "message": str(e)}

    def list_buckets(self) -> List[str]:
        if self._connection is None:
            self.connect()
        response = self._connection.list_buckets()
        return [b["Name"] for b in response.get("Buckets", [])]

    def list_objects(self, bucket: str, prefix: str = "") -> List[str]:
        if self._connection is None:
            self.connect()
        response = self._connection.list_objects_v2(Bucket=bucket, Prefix=prefix)
        return [obj["Key"] for obj in response.get("Contents", [])]

    def read_data(self, query_or_config: Dict[str, Any]) -> pd.DataFrame:
        if self._connection is None:
            self.connect()
        bucket = query_or_config.get("bucket")
        key = query_or_config.get("key") or query_or_config.get("file_path")
        file_format = query_or_config.get("format", "csv").lower()
        response = self._connection.get_object(Bucket=bucket, Key=key)
        data = response["Body"].read()
        return self._parse_data(data, file_format, query_or_config)

    def _parse_data(self, data: bytes, file_format: str, config: Dict) -> pd.DataFrame:
        if file_format == "csv":
            sep = config.get("delimiter", ",")
            return pd.read_csv(io.BytesIO(data), sep=sep)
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
        bucket = config.get("bucket")
        key = config.get("key") or config.get("file_path")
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
        self._connection.put_object(Bucket=bucket, Key=key, Body=buffer.getvalue())
        return {"rows_written": len(df)}
