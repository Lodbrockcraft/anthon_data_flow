from typing import List, Optional, Dict, Any
from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from datetime import datetime

from ..database import get_db
from ..models.pipeline import Pipeline, PipelineRun
from ..services.pipeline_executor import execute_pipeline, preview_pipeline

router = APIRouter(prefix="/pipelines", tags=["pipelines"])


class PipelineCreate(BaseModel):
    name: str
    description: Optional[str] = None
    folder_id: Optional[int] = None
    source_connection_id: Optional[int] = None
    source_type: Optional[str] = None
    source_config: Optional[Dict[str, Any]] = {}
    destination_connection_id: Optional[int] = None
    destination_type: Optional[str] = None
    destination_config: Optional[Dict[str, Any]] = {}
    mapping: Optional[List[Dict]] = []
    transformations: Optional[List[Dict]] = []
    schedule: Optional[str] = None


class PipelineUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    folder_id: Optional[int] = None
    source_connection_id: Optional[int] = None
    source_type: Optional[str] = None
    source_config: Optional[Dict[str, Any]] = None
    destination_connection_id: Optional[int] = None
    destination_type: Optional[str] = None
    destination_config: Optional[Dict[str, Any]] = None
    mapping: Optional[List[Dict]] = None
    transformations: Optional[List[Dict]] = None
    schedule: Optional[str] = None
    is_active: Optional[bool] = None


class PipelineOut(BaseModel):
    id: int
    name: str
    description: Optional[str]
    folder_id: Optional[int]
    source_connection_id: Optional[int]
    source_type: Optional[str]
    source_config: Optional[Dict[str, Any]]
    destination_connection_id: Optional[int]
    destination_type: Optional[str]
    destination_config: Optional[Dict[str, Any]]
    mapping: Optional[List[Any]]
    transformations: Optional[List[Any]]
    schedule: Optional[str]
    is_active: bool
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class PipelineRunOut(BaseModel):
    id: int
    pipeline_id: int
    status: str
    start_time: Optional[datetime]
    end_time: Optional[datetime]
    rows_read: Optional[int]
    rows_written: Optional[int]
    error_message: Optional[str]

    class Config:
        from_attributes = True


@router.get("", response_model=List[PipelineOut])
async def get_pipelines(folder_id: Optional[int] = None, db: AsyncSession = Depends(get_db)):
    query = select(Pipeline)
    if folder_id is not None:
        query = query.where(Pipeline.folder_id == folder_id)
    result = await db.execute(query.order_by(Pipeline.name))
    return result.scalars().all()


@router.get("/{pipeline_id}", response_model=PipelineOut)
async def get_pipeline(pipeline_id: int, db: AsyncSession = Depends(get_db)):
    p = await db.get(Pipeline, pipeline_id)
    if not p:
        raise HTTPException(status_code=404, detail="Pipeline not found")
    return p


@router.post("", response_model=PipelineOut, status_code=201)
async def create_pipeline(data: PipelineCreate, db: AsyncSession = Depends(get_db)):
    pipeline = Pipeline(**data.model_dump())
    db.add(pipeline)
    await db.commit()
    await db.refresh(pipeline)
    return pipeline


@router.put("/{pipeline_id}", response_model=PipelineOut)
async def update_pipeline(pipeline_id: int, data: PipelineUpdate, db: AsyncSession = Depends(get_db)):
    p = await db.get(Pipeline, pipeline_id)
    if not p:
        raise HTTPException(status_code=404, detail="Pipeline not found")
    for field, value in data.model_dump(exclude_none=True).items():
        setattr(p, field, value)
    p.updated_at = datetime.utcnow()
    await db.commit()
    await db.refresh(p)
    return p


@router.delete("/{pipeline_id}", status_code=204)
async def delete_pipeline(pipeline_id: int, db: AsyncSession = Depends(get_db)):
    p = await db.get(Pipeline, pipeline_id)
    if not p:
        raise HTTPException(status_code=404, detail="Pipeline not found")
    await db.delete(p)
    await db.commit()


@router.post("/{pipeline_id}/run")
async def run_pipeline(pipeline_id: int, background_tasks: BackgroundTasks, db: AsyncSession = Depends(get_db)):
    p = await db.get(Pipeline, pipeline_id)
    if not p:
        raise HTTPException(status_code=404, detail="Pipeline not found")
    background_tasks.add_task(execute_pipeline, pipeline_id, db)
    return {"message": f"Pipeline '{p.name}' started", "pipeline_id": pipeline_id}


@router.get("/{pipeline_id}/runs", response_model=List[PipelineRunOut])
async def get_pipeline_runs(pipeline_id: int, limit: int = 20, db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(PipelineRun)
        .where(PipelineRun.pipeline_id == pipeline_id)
        .order_by(PipelineRun.start_time.desc())
        .limit(limit)
    )
    return result.scalars().all()


@router.post("/{pipeline_id}/preview")
async def preview_pipeline_data(pipeline_id: int, limit: int = 100, db: AsyncSession = Depends(get_db)):
    try:
        return await preview_pipeline(pipeline_id, db, limit)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
