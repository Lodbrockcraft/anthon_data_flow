from typing import Any, Dict
import pandas as pd
import httpx
from loguru import logger
from .base import BaseConnector


class RestAPIConnector(BaseConnector):
    def connect(self) -> None:
        cfg = self.config
        extra = cfg.get("extra_params", {})
        headers = extra.get("headers", {})
        auth_type = extra.get("auth_type", "none")
        if auth_type == "bearer":
            headers["Authorization"] = f"Bearer {cfg.get('password') or extra.get('token')}"
        elif auth_type == "api_key":
            key_header = extra.get("api_key_header", "X-API-Key")
            headers[key_header] = cfg.get("password") or extra.get("api_key")
        elif auth_type == "basic":
            import base64
            creds = base64.b64encode(
                f"{cfg.get('username')}:{cfg.get('password')}".encode()
            ).decode()
            headers["Authorization"] = f"Basic {creds}"
        self._headers = headers
        self._base_url = cfg.get("host") or extra.get("base_url", "")
        logger.info(f"REST API connector configured: {self._base_url}")

    def test_connection(self) -> Dict[str, Any]:
        try:
            self.connect()
            extra = self.config.get("extra_params", {})
            test_endpoint = extra.get("test_endpoint", "/")
            url = f"{self._base_url.rstrip('/')}/{test_endpoint.lstrip('/')}"
            response = httpx.get(url, headers=self._headers, timeout=10)
            if response.status_code < 400:
                return {"success": True, "message": f"HTTP {response.status_code}"}
            return {"success": False, "message": f"HTTP {response.status_code}: {response.text[:200]}"}
        except Exception as e:
            return {"success": False, "message": str(e)}

    def read_data(self, query_or_config: Dict[str, Any]) -> pd.DataFrame:
        if not hasattr(self, "_headers"):
            self.connect()
        endpoint = query_or_config.get("endpoint", "/")
        method = query_or_config.get("method", "GET").upper()
        params = query_or_config.get("params", {})
        body = query_or_config.get("body", {})
        data_path = query_or_config.get("data_path")
        pagination = query_or_config.get("pagination", {})
        url = f"{self._base_url.rstrip('/')}/{endpoint.lstrip('/')}"
        all_records = []
        page = 1
        while True:
            if pagination:
                params[pagination.get("page_param", "page")] = page
            if method == "GET":
                response = httpx.get(url, headers=self._headers, params=params, timeout=30)
            else:
                response = httpx.post(url, headers=self._headers, params=params, json=body, timeout=30)
            response.raise_for_status()
            data = response.json()
            if data_path:
                for key in data_path.split("."):
                    data = data.get(key, [])
            if isinstance(data, list):
                all_records.extend(data)
            else:
                all_records.append(data)
            if not pagination or not data or len(data) < pagination.get("page_size", 100):
                break
            page += 1
        return pd.DataFrame(all_records)

    def write_data(self, df: pd.DataFrame, config: Dict[str, Any]) -> Dict[str, Any]:
        if not hasattr(self, "_headers"):
            self.connect()
        endpoint = config.get("endpoint", "/")
        method = config.get("method", "POST").upper()
        url = f"{self._base_url.rstrip('/')}/{endpoint.lstrip('/')}"
        records = df.to_dict(orient="records")
        batch_size = config.get("batch_size", 100)
        rows_written = 0
        for i in range(0, len(records), batch_size):
            batch = records[i:i + batch_size]
            payload = {config.get("body_key", "data"): batch} if config.get("body_key") else batch
            if method == "POST":
                response = httpx.post(url, headers=self._headers, json=payload, timeout=30)
            else:
                response = httpx.put(url, headers=self._headers, json=payload, timeout=30)
            response.raise_for_status()
            rows_written += len(batch)
        return {"rows_written": rows_written}
