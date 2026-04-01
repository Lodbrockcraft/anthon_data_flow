from sqlalchemy import Column, Integer, String, Boolean, DateTime, Text, JSON, ForeignKey, BigInteger
from sqlalchemy.orm import relationship
from datetime import datetime
from ..database import Base


class Pipeline(Base):
    __tablename__ = "pipelines"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)
    folder_id = Column(Integer, ForeignKey("folders.id"), nullable=True)
    source_connection_id = Column(Integer, ForeignKey("connections.id"), nullable=True)
    source_type = Column(String(50), nullable=True)
    source_config = Column(JSON, nullable=True, default={})
    destination_connection_id = Column(Integer, ForeignKey("connections.id"), nullable=True)
    destination_type = Column(String(50), nullable=True)
    destination_config = Column(JSON, nullable=True, default={})
    mapping = Column(JSON, nullable=True, default=[])  # column mappings
    transformations = Column(JSON, nullable=True, default=[])
    schedule = Column(String(100), nullable=True)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    runs = relationship("PipelineRun", back_populates="pipeline", cascade="all, delete-orphan")
    source_connection = relationship("Connection", foreign_keys=[source_connection_id])
    destination_connection = relationship("Connection", foreign_keys=[destination_connection_id])


class PipelineRun(Base):
    __tablename__ = "pipeline_runs"

    id = Column(Integer, primary_key=True, index=True)
    pipeline_id = Column(Integer, ForeignKey("pipelines.id"), nullable=False)
    status = Column(String(20), default="pending")  # pending/running/success/failed
    start_time = Column(DateTime, nullable=True)
    end_time = Column(DateTime, nullable=True)
    rows_read = Column(BigInteger, nullable=True, default=0)
    rows_written = Column(BigInteger, nullable=True, default=0)
    error_message = Column(Text, nullable=True)
    log = Column(Text, nullable=True)

    pipeline = relationship("Pipeline", back_populates="runs")
