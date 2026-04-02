from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from datetime import datetime

from ..database import get_db
from ..models.folder import Folder

router = APIRouter(prefix="/folders", tags=["folders"])


class FolderCreate(BaseModel):
    name: str
    parent_id: Optional[int] = None
    folder_type: str
    description: Optional[str] = None


class FolderUpdate(BaseModel):
    name: Optional[str] = None
    parent_id: Optional[int] = None
    description: Optional[str] = None


class FolderOut(BaseModel):
    id: int
    name: str
    parent_id: Optional[int]
    folder_type: str
    path: str
    description: Optional[str]
    created_at: datetime
    children: List["FolderOut"] = []

    class Config:
        from_attributes = True


FolderOut.model_rebuild()


def folder_to_dict(f) -> dict:
    return {
        "id": f.id,
        "name": f.name,
        "parent_id": f.parent_id,
        "folder_type": f.folder_type,
        "path": f.path,
        "description": f.description,
        "created_at": f.created_at,
        "children": [],
    }


def build_tree(folders: list, parent_id: Optional[int] = None) -> list:
    result = []
    for f in folders:
        if f.parent_id == parent_id:
            item = folder_to_dict(f)
            item["children"] = build_tree(folders, f.id)
            result.append(FolderOut(**item))
    return result


@router.get("", response_model=List[FolderOut])
async def get_folders(folder_type: Optional[str] = None, db: AsyncSession = Depends(get_db)):
    query = select(Folder)
    if folder_type:
        query = query.where(Folder.folder_type == folder_type)
    result = await db.execute(query)
    folders = result.scalars().all()
    return build_tree(list(folders))


@router.post("", response_model=FolderOut, status_code=201)
async def create_folder(data: FolderCreate, db: AsyncSession = Depends(get_db)):
    if data.parent_id:
        parent = await db.get(Folder, data.parent_id)
        if not parent:
            raise HTTPException(status_code=404, detail="Parent folder not found")
        path = f"{parent.path}/{data.name}"
    else:
        path = f"/{data.name}"
    folder = Folder(
        name=data.name,
        parent_id=data.parent_id,
        folder_type=data.folder_type,
        path=path,
        description=data.description,
    )
    db.add(folder)
    await db.commit()
    await db.refresh(folder)
    return FolderOut(**folder_to_dict(folder))


@router.put("/{folder_id}", response_model=FolderOut)
async def update_folder(folder_id: int, data: FolderUpdate, db: AsyncSession = Depends(get_db)):
    folder = await db.get(Folder, folder_id)
    if not folder:
        raise HTTPException(status_code=404, detail="Folder not found")
    if data.name is not None:
        folder.name = data.name
    if data.parent_id is not None:
        folder.parent_id = data.parent_id
    if data.description is not None:
        folder.description = data.description
    folder.updated_at = datetime.utcnow()
    await db.commit()
    await db.refresh(folder)
    return FolderOut(**folder_to_dict(folder))


@router.delete("/{folder_id}", status_code=204)
async def delete_folder(folder_id: int, db: AsyncSession = Depends(get_db)):
    folder = await db.get(Folder, folder_id)
    if not folder:
        raise HTTPException(status_code=404, detail="Folder not found")
    await db.delete(folder)
    await db.commit()
