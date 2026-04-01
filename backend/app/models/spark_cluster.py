from sqlalchemy import Column, Integer, String, Boolean, DateTime, JSON
from datetime import datetime
from ..database import Base


class SparkCluster(Base):
    __tablename__ = "spark_clusters"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False)
    cluster_type = Column(String(50), nullable=False)  # local/databricks/synapse
    config = Column(JSON, nullable=True, default={})
    status = Column(String(50), default="stopped")  # stopped/starting/running/error
    is_default = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
