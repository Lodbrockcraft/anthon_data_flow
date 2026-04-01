from typing import Any, Dict
from .base import BaseConnector


def get_connector(conn_type: str, config: Dict[str, Any]) -> BaseConnector:
    """Factory function to return the appropriate connector by type."""
    conn_type = conn_type.lower()

    if conn_type == "sqlserver":
        from .sql.sqlserver import SQLServerConnector
        return SQLServerConnector(config)
    elif conn_type == "mysql":
        from .sql.mysql import MySQLConnector
        return MySQLConnector(config)
    elif conn_type == "oracle":
        from .sql.oracle import OracleConnector
        return OracleConnector(config)
    elif conn_type == "postgresql":
        from .sql.postgresql import PostgreSQLConnector
        return PostgreSQLConnector(config)
    elif conn_type == "snowflake":
        from .sql.snowflake_conn import SnowflakeConnector
        return SnowflakeConnector(config)
    elif conn_type == "bigquery":
        from .sql.bigquery_conn import BigQueryConnector
        return BigQueryConnector(config)
    elif conn_type == "azure_blob":
        from .storage.azure_blob import AzureBlobConnector
        return AzureBlobConnector(config)
    elif conn_type == "s3":
        from .storage.s3 import S3Connector
        return S3Connector(config)
    elif conn_type == "gcs":
        from .storage.gcs import GCSConnector
        return GCSConnector(config)
    elif conn_type == "sharepoint":
        from .sharepoint import SharePointConnector
        return SharePointConnector(config)
    elif conn_type in ("rest_api", "soap_api"):
        from .rest_api import RestAPIConnector
        return RestAPIConnector(config)
    else:
        raise ValueError(f"Unsupported connector type: {conn_type}")
