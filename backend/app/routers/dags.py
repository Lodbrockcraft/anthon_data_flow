from typing import List, Optional, Dict, Any
from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from datetime import datetime

from ..database import get_db
from ..models.dag import DAG, DAGRun, DAGTask
from ..services.scheduler import schedule_dag, unschedule_dag, run_dag

router = APIRouter(prefix="/dags", tags=["dags"])


class DAGCreate(BaseModel):
    name: str
    description: Optional[str] = None
    schedule: Optional[str] = None
    folder_id: Optional[int] = None
    dag_definition: Optional[Dict[str, Any]] = {"nodes": [], "edges": []}
    tags: Optional[List[str]] = []


class DAGUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    schedule: Optional[str] = None
    is_active: Optional[bool] = None
    folder_id: Optional[int] = None
    dag_definition: Optional[Dict[str, Any]] = None
    tags: Optional[List[str]] = None


class DAGOut(BaseModel):
    id: int
    name: str
    description: Optional[str]
    schedule: Optional[str]
    is_active: bool
    folder_id: Optional[int]
    dag_definition: Optional[Dict[str, Any]]
    tags: Optional[List[str]]
    created_at: datetime
    updated_at: datetime
    last_run: Optional[datetime]

    class Config:
        from_attributes = True


class DAGRunOut(BaseModel):
    id: int
    dag_id: int
    status: str
    start_time: Optional[datetime]
    end_time: Optional[datetime]
    triggered_by: Optional[str]

    class Config:
        from_attributes = True


@router.get("", response_model=List[DAGOut])
async def get_dags(folder_id: Optional[int] = None, db: AsyncSession = Depends(get_db)):
    query = select(DAG)
    if folder_id is not None:
        query = query.where(DAG.folder_id == folder_id)
    result = await db.execute(query.order_by(DAG.name))
    return result.scalars().all()


@router.get("/{dag_id}", response_model=DAGOut)
async def get_dag(dag_id: int, db: AsyncSession = Depends(get_db)):
    dag = await db.get(DAG, dag_id)
    if not dag:
        raise HTTPException(status_code=404, detail="DAG not found")
    return dag


@router.post("", response_model=DAGOut, status_code=201)
async def create_dag(data: DAGCreate, db: AsyncSession = Depends(get_db)):
    dag = DAG(**data.model_dump())
    db.add(dag)
    await db.commit()
    await db.refresh(dag)
    await schedule_dag(dag)
    return dag


@router.put("/{dag_id}", response_model=DAGOut)
async def update_dag(dag_id: int, data: DAGUpdate, db: AsyncSession = Depends(get_db)):
    dag = await db.get(DAG, dag_id)
    if not dag:
        raise HTTPException(status_code=404, detail="DAG not found")
    for field, value in data.model_dump(exclude_none=True).items():
        setattr(dag, field, value)
    dag.updated_at = datetime.utcnow()
    await db.commit()
    await db.refresh(dag)
    await schedule_dag(dag)
    return dag


@router.delete("/{dag_id}", status_code=204)
async def delete_dag(dag_id: int, db: AsyncSession = Depends(get_db)):
    dag = await db.get(DAG, dag_id)
    if not dag:
        raise HTTPException(status_code=404, detail="DAG not found")
    await unschedule_dag(dag_id)
    await db.delete(dag)
    await db.commit()


@router.post("/{dag_id}/trigger")
async def trigger_dag(dag_id: int, background_tasks: BackgroundTasks, db: AsyncSession = Depends(get_db)):
    dag = await db.get(DAG, dag_id)
    if not dag:
        raise HTTPException(status_code=404, detail="DAG not found")
    background_tasks.add_task(run_dag, dag_id)
    return {"message": f"DAG '{dag.name}' triggered", "dag_id": dag_id}


@router.get("/{dag_id}/runs", response_model=List[DAGRunOut])
async def get_dag_runs(dag_id: int, limit: int = 20, db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(DAGRun)
        .where(DAGRun.dag_id == dag_id)
        .order_by(DAGRun.start_time.desc())
        .limit(limit)
    )
    return result.scalars().all()


@router.get("/{dag_id}/runs/{run_id}")
async def get_dag_run(dag_id: int, run_id: int, db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(DAGRun).where(DAGRun.id == run_id, DAGRun.dag_id == dag_id)
    )
    run = result.scalar_one_or_none()
    if not run:
        raise HTTPException(status_code=404, detail="Run not found")
    return {
        "id": run.id,
        "dag_id": run.dag_id,
        "status": run.status,
        "start_time": run.start_time,
        "end_time": run.end_time,
        "triggered_by": run.triggered_by,
        "log": run.log,
    }
