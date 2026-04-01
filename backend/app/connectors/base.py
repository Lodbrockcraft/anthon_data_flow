from abc import ABC, abstractmethod
from typing import Any, Dict, Optional
import pandas as pd


class BaseConnector(ABC):
    def __init__(self, config: Dict[str, Any]):
        self.config = config
        self._connection = None

    @abstractmethod
    def connect(self) -> None:
        """Establish connection to the data source."""
        pass

    @abstractmethod
    def test_connection(self) -> Dict[str, Any]:
        """Test the connection. Returns dict with success bool and message."""
        pass

    @abstractmethod
    def read_data(self, query_or_config: Dict[str, Any]) -> pd.DataFrame:
        """Read data and return as a pandas DataFrame."""
        pass

    @abstractmethod
    def write_data(self, df: pd.DataFrame, config: Dict[str, Any]) -> Dict[str, Any]:
        """Write DataFrame to the destination. Returns dict with rows_written."""
        pass

    def disconnect(self) -> None:
        """Close the connection."""
        if self._connection:
            try:
                self._connection.close()
            except Exception:
                pass
            self._connection = None

    def __enter__(self):
        self.connect()
        return self

    def __exit__(self, exc_type, exc_val, exc_tb):
        self.disconnect()
