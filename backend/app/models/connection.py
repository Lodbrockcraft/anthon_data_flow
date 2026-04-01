from sqlalchemy import Column, Integer, String, Boolean, DateTime, Text, JSON
from datetime import datetime
from ..database import Base


class Connection(Base):
    __tablename__ = "connections"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False, unique=True)
    conn_type = Column(String(50), nullable=False)
    # Types: sqlserver/oracle/mysql/postgresql/snowflake/bigquery/
    #        azure_blob/s3/gcs/sharepoint/rest_api/soap_api/databricks/synapse
    host = Column(String(512), nullable=True)
    port = Column(Integer, nullable=True)
    database = Column(String(255), nullable=True)
    username = Column(String(255), nullable=True)
    password = Column(Text, nullable=True)  # stored encrypted
    extra_params = Column(JSON, nullable=True, default={})
    description = Column(Text, nullable=True)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
