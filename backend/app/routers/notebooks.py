from typing import List, Optional, Dict, Any
from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from datetime import datetime

from ..database import get_db
from ..models.notebook import Notebook, NotebookRun
from ..services.notebook_executor import execute_notebook, execute_python_cell

router = APIRouter(prefix="/notebooks", tags=["notebooks"])


class NotebookCreate(BaseModel):
    name: str
    folder_id: Optional[int] = None
    content: Optional[Dict[str, Any]] = {"cells": []}
    kernel: str = "python"
    spark_config: Optional[Dict[str, Any]] = {}
    description: Optional[str] = None


class NotebookUpdate(BaseModel):
    name: Optional[str] = None
    folder_id: Optional[int] = None
    content: Optional[Dict[str, Any]] = None
    kernel: Optional[str] = None
    spark_config: Optional[Dict[str, Any]] = None
    description: Optional[str] = None


class NotebookOut(BaseModel):
    id: int
    name: str
    folder_id: Optional[int]
    content: Optional[Dict[str, Any]]
    kernel: str
    spark_config: Optional[Dict[str, Any]]
    description: Optional[str]
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class NotebookRunOut(BaseModel):
    id: int
    notebook_id: int
    status: str
    start_time: Optional[datetime]
    end_time: Optional[datetime]
    error: Optional[str]

    class Config:
        from_attributes = True


class RunCellRequest(BaseModel):
    source: str
    kernel: str = "python"
    context: Optional[Dict[str, Any]] = {}


@router.get("", response_model=List[NotebookOut])
async def get_notebooks(folder_id: Optional[int] = None, db: AsyncSession = Depends(get_db)):
    query = select(Notebook)
    if folder_id is not None:
        query = query.where(Notebook.folder_id == folder_id)
    result = await db.execute(query.order_by(Notebook.name))
    return result.scalars().all()


@router.get("/{notebook_id}", response_model=NotebookOut)
async def get_notebook(notebook_id: int, db: AsyncSession = Depends(get_db)):
    nb = await db.get(Notebook, notebook_id)
    if not nb:
        raise HTTPException(status_code=404, detail="Notebook not found")
    return nb


@router.post("", response_model=NotebookOut, status_code=201)
async def create_notebook(data: NotebookCreate, db: AsyncSession = Depends(get_db)):
    nb = Notebook(**data.model_dump())
    db.add(nb)
    await db.commit()
    await db.refresh(nb)
    return nb


@router.put("/{notebook_id}", response_model=NotebookOut)
async def update_notebook(notebook_id: int, data: NotebookUpdate, db: AsyncSession = Depends(get_db)):
    nb = await db.get(Notebook, notebook_id)
    if not nb:
        raise HTTPException(status_code=404, detail="Notebook not found")
    for field, value in data.model_dump(exclude_none=True).items():
        setattr(nb, field, value)
    nb.updated_at = datetime.utcnow()
    await db.commit()
    await db.refresh(nb)
    return nb


@router.delete("/{notebook_id}", status_code=204)
async def delete_notebook(notebook_id: int, db: AsyncSession = Depends(get_db)):
    nb = await db.get(Notebook, notebook_id)
    if not nb:
        raise HTTPException(status_code=404, detail="Notebook not found")
    await db.delete(nb)
    await db.commit()


@router.post("/{notebook_id}/run")
async def run_notebook(
    notebook_id: int,
    background_tasks: BackgroundTasks,
    cluster_id: Optional[int] = None,
    db: AsyncSession = Depends(get_db),
):
    nb = await db.get(Notebook, notebook_id)
    if not nb:
        raise HTTPException(status_code=404, detail="Notebook not found")
    background_tasks.add_task(execute_notebook, notebook_id, db, cluster_id)
    return {"message": f"Notebook '{nb.name}' execution started", "notebook_id": notebook_id}


@router.post("/{notebook_id}/run-cell")
async def run_cell(notebook_id: int, request: RunCellRequest):
    result = execute_python_cell(request.source, request.context or {})
    return result


@router.get("/{notebook_id}/runs", response_model=List[NotebookRunOut])
async def get_notebook_runs(notebook_id: int, limit: int = 20, db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(NotebookRun)
        .where(NotebookRun.notebook_id == notebook_id)
        .order_by(NotebookRun.start_time.desc())
        .limit(limit)
    )
    return result.scalars().all()
