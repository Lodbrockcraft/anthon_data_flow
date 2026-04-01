from sqlalchemy import Column, Integer, String, Boolean, DateTime, Text, JSON, ForeignKey
from sqlalchemy.orm import relationship
from datetime import datetime
from ..database import Base


class Notebook(Base):
    __tablename__ = "notebooks"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False)
    folder_id = Column(Integer, ForeignKey("folders.id"), nullable=True)
    content = Column(JSON, nullable=True, default={"cells": []})
    kernel = Column(String(50), nullable=False, default="python")  # python/spark
    spark_config = Column(JSON, nullable=True, default={})
    description = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    runs = relationship("NotebookRun", back_populates="notebook", cascade="all, delete-orphan")


class NotebookRun(Base):
    __tablename__ = "notebook_runs"

    id = Column(Integer, primary_key=True, index=True)
    notebook_id = Column(Integer, ForeignKey("notebooks.id"), nullable=False)
    status = Column(String(20), default="pending")  # pending/running/success/failed
    start_time = Column(DateTime, nullable=True)
    end_time = Column(DateTime, nullable=True)
    output = Column(JSON, nullable=True, default=[])
    error = Column(Text, nullable=True)

    notebook = relationship("Notebook", back_populates="runs")
