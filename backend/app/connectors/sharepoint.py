from typing import Any, Dict, List
import io
import pandas as pd
from loguru import logger
from .base import BaseConnector


class SharePointConnector(BaseConnector):
    def connect(self) -> None:
        try:
            from office365.runtime.auth.authentication_context import AuthenticationContext
            from office365.sharepoint.client_context import ClientContext
            cfg = self.config
            extra = cfg.get("extra_params", {})
            site_url = cfg.get("host") or extra.get("site_url")
            username = cfg.get("username")
            password = cfg.get("password")
            client_id = extra.get("client_id")
            client_secret = extra.get("client_secret")
            if client_id and client_secret:
                ctx_auth = AuthenticationContext(site_url)
                ctx_auth.acquire_token_for_app(client_id=client_id, client_secret=client_secret)
                self._connection = ClientContext(site_url, ctx_auth)
            else:
                ctx_auth = AuthenticationContext(site_url)
                ctx_auth.acquire_token_for_user(username=username, password=password)
                self._connection = ClientContext(site_url, ctx_auth)
            logger.info(f"Connected to SharePoint: {site_url}")
        except Exception as e:
            logger.error(f"SharePoint connection failed: {e}")
            raise

    def test_connection(self) -> Dict[str, Any]:
        try:
            self.connect()
            web = self._connection.web
            self._connection.load(web)
            self._connection.execute_query()
            return {"success": True, "message": f"Connected to: {web.title}"}
        except Exception as e:
            return {"success": False, "message": str(e)}

    def read_data(self, query_or_config: Dict[str, Any]) -> pd.DataFrame:
        if self._connection is None:
            self.connect()
        source_type = query_or_config.get("source_type", "list")
        if source_type == "list":
            return self._read_list(query_or_config)
        else:
            return self._read_file(query_or_config)

    def _read_list(self, config: Dict) -> pd.DataFrame:
        list_name = config.get("list_name")
        sp_list = self._connection.web.lists.get_by_title(list_name)
        items = sp_list.items.get().execute_query()
        rows = []
        for item in items:
            row = {k: v for k, v in item.properties.items()
                   if not k.startswith("odata") and not k.startswith("_")}
            rows.append(row)
        return pd.DataFrame(rows)

    def _read_file(self, config: Dict) -> pd.DataFrame:
        file_path = config.get("file_path")
        file_format = config.get("format", "csv").lower()
        file = self._connection.web.get_file_by_server_relative_path(file_path)
        response = file.download().execute_query()
        data = response.content
        if file_format == "csv":
            return pd.read_csv(io.BytesIO(data))
        elif file_format in ("xlsx", "excel"):
            return pd.read_excel(io.BytesIO(data), sheet_name=config.get("sheet_name", 0))
        else:
            return pd.read_csv(io.BytesIO(data))

    def write_data(self, df: pd.DataFrame, config: Dict[str, Any]) -> Dict[str, Any]:
        if self._connection is None:
            self.connect()
        target_type = config.get("target_type", "file")
        if target_type == "list":
            list_name = config.get("list_name")
            sp_list = self._connection.web.lists.get_by_title(list_name)
            for _, row in df.iterrows():
                sp_list.add_item(row.to_dict())
            self._connection.execute_query()
        else:
            folder_url = config.get("folder_url")
            file_name = config.get("file_name", "output.csv")
            buffer = io.BytesIO()
            df.to_csv(buffer, index=False)
            buffer.seek(0)
            folder = self._connection.web.get_folder_by_server_relative_path(folder_url)
            folder.upload_file(file_name, buffer.getvalue()).execute_query()
        return {"rows_written": len(df)}
