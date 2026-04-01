from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from datetime import datetime

from ..database import get_db
from ..models.python_file import PythonFile, PythonFileRun
from ..services.notebook_executor import execute_python_file

router = APIRouter(prefix="/python-files", tags=["python_files"])


class PythonFileCreate(BaseModel):
    name: str
    folder_id: Optional[int] = None
    content: Optional[str] = ""
    description: Optional[str] = None


class PythonFileUpdate(BaseModel):
    name: Optional[str] = None
    folder_id: Optional[int] = None
    content: Optional[str] = None
    description: Optional[str] = None


class PythonFileOut(BaseModel):
    id: int
    name: str
    folder_id: Optional[int]
    content: Optional[str]
    description: Optional[str]
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class PythonFileRunOut(BaseModel):
    id: int
    file_id: int
    status: str
    start_time: Optional[datetime]
    end_time: Optional[datetime]
    output: Optional[str]
    error: Optional[str]

    class Config:
        from_attributes = True


@router.get("", response_model=List[PythonFileOut])
async def get_python_files(folder_id: Optional[int] = None, db: AsyncSession = Depends(get_db)):
    query = select(PythonFile)
    if folder_id is not None:
        query = query.where(PythonFile.folder_id == folder_id)
    result = await db.execute(query.order_by(PythonFile.name))
    return result.scalars().all()


@router.get("/{file_id}", response_model=PythonFileOut)
async def get_python_file(file_id: int, db: AsyncSession = Depends(get_db)):
    f = await db.get(PythonFile, file_id)
    if not f:
        raise HTTPException(status_code=404, detail="Python file not found")
    return f


@router.post("", response_model=PythonFileOut, status_code=201)
async def create_python_file(data: PythonFileCreate, db: AsyncSession = Depends(get_db)):
    f = PythonFile(**data.model_dump())
    db.add(f)
    await db.commit()
    await db.refresh(f)
    return f


@router.put("/{file_id}", response_model=PythonFileOut)
async def update_python_file(file_id: int, data: PythonFileUpdate, db: AsyncSession = Depends(get_db)):
    f = await db.get(PythonFile, file_id)
    if not f:
        raise HTTPException(status_code=404, detail="Python file not found")
    for field, value in data.model_dump(exclude_none=True).items():
        setattr(f, field, value)
    f.updated_at = datetime.utcnow()
    await db.commit()
    await db.refresh(f)
    return f


@router.delete("/{file_id}", status_code=204)
async def delete_python_file(file_id: int, db: AsyncSession = Depends(get_db)):
    f = await db.get(PythonFile, file_id)
    if not f:
        raise HTTPException(status_code=404, detail="Python file not found")
    await db.delete(f)
    await db.commit()


@router.post("/{file_id}/run")
async def run_python_file(file_id: int, background_tasks: BackgroundTasks, db: AsyncSession = Depends(get_db)):
    f = await db.get(PythonFile, file_id)
    if not f:
        raise HTTPException(status_code=404, detail="Python file not found")
    background_tasks.add_task(execute_python_file, file_id, db)
    return {"message": f"Python file '{f.name}' execution started", "file_id": file_id}


@router.get("/{file_id}/runs", response_model=List[PythonFileRunOut])
async def get_python_file_runs(file_id: int, limit: int = 20, db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(PythonFileRun)
        .where(PythonFileRun.file_id == file_id)
        .order_by(PythonFileRun.start_time.desc())
        .limit(limit)
    )
    return result.scalars().all()
