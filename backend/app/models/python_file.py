from sqlalchemy import Column, Integer, String, DateTime, Text, JSON, ForeignKey
from sqlalchemy.orm import relationship
from datetime import datetime
from ..database import Base


class PythonFile(Base):
    __tablename__ = "python_files"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False)
    folder_id = Column(Integer, ForeignKey("folders.id"), nullable=True)
    content = Column(Text, nullable=True, default="")
    description = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    runs = relationship("PythonFileRun", back_populates="python_file", cascade="all, delete-orphan")


class PythonFileRun(Base):
    __tablename__ = "python_file_runs"

    id = Column(Integer, primary_key=True, index=True)
    file_id = Column(Integer, ForeignKey("python_files.id"), nullable=False)
    status = Column(String(20), default="pending")  # pending/running/success/failed
    start_time = Column(DateTime, nullable=True)
    end_time = Column(DateTime, nullable=True)
    output = Column(Text, nullable=True)
    error = Column(Text, nullable=True)

    python_file = relationship("PythonFile", back_populates="runs")
