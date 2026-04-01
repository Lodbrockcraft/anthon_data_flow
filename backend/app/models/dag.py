from sqlalchemy import Column, Integer, String, Boolean, DateTime, Text, JSON, ForeignKey
from sqlalchemy.orm import relationship
from datetime import datetime
from ..database import Base


class DAG(Base):
    __tablename__ = "dags"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)
    schedule = Column(String(100), nullable=True)  # cron expression
    is_active = Column(Boolean, default=True)
    folder_id = Column(Integer, ForeignKey("folders.id"), nullable=True)
    dag_definition = Column(JSON, nullable=True, default={"nodes": [], "edges": []})
    tags = Column(JSON, nullable=True, default=[])
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    last_run = Column(DateTime, nullable=True)
    next_run = Column(DateTime, nullable=True)

    runs = relationship("DAGRun", back_populates="dag", cascade="all, delete-orphan")
    tasks = relationship("DAGTask", back_populates="dag", cascade="all, delete-orphan")


class DAGRun(Base):
    __tablename__ = "dag_runs"

    id = Column(Integer, primary_key=True, index=True)
    dag_id = Column(Integer, ForeignKey("dags.id"), nullable=False)
    status = Column(String(20), default="pending")  # pending/running/success/failed
    start_time = Column(DateTime, nullable=True)
    end_time = Column(DateTime, nullable=True)
    triggered_by = Column(String(100), nullable=True, default="manual")
    log = Column(Text, nullable=True)

    dag = relationship("DAG", back_populates="runs")


class DAGTask(Base):
    __tablename__ = "dag_tasks"

    id = Column(Integer, primary_key=True, index=True)
    dag_id = Column(Integer, ForeignKey("dags.id"), nullable=False)
    task_id = Column(String(255), nullable=False)
    task_type = Column(String(100), nullable=False)
    operator = Column(String(100), nullable=False)
    params = Column(JSON, nullable=True, default={})
    dependencies = Column(JSON, nullable=True, default=[])

    dag = relationship("DAG", back_populates="tasks")
