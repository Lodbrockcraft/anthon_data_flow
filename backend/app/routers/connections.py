from typing import List, Optional, Dict, Any
from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from datetime import datetime

from ..database import get_db
from ..models.connection import Connection
from ..connectors import get_connector

router = APIRouter(prefix="/connections", tags=["connections"])


class ConnectionCreate(BaseModel):
    name: str
    conn_type: str
    host: Optional[str] = None
    port: Optional[int] = None
    database: Optional[str] = None
    username: Optional[str] = None
    password: Optional[str] = None
    extra_params: Optional[Dict[str, Any]] = {}
    description: Optional[str] = None


class ConnectionUpdate(BaseModel):
    name: Optional[str] = None
    host: Optional[str] = None
    port: Optional[int] = None
    database: Optional[str] = None
    username: Optional[str] = None
    password: Optional[str] = None
    extra_params: Optional[Dict[str, Any]] = None
    description: Optional[str] = None
    is_active: Optional[bool] = None


class ConnectionOut(BaseModel):
    id: int
    name: str
    conn_type: str
    host: Optional[str]
    port: Optional[int]
    database: Optional[str]
    username: Optional[str]
    extra_params: Optional[Dict[str, Any]]
    description: Optional[str]
    is_active: bool
    created_at: datetime

    class Config:
        from_attributes = True


@router.get("", response_model=List[ConnectionOut])
async def get_connections(conn_type: Optional[str] = None, db: AsyncSession = Depends(get_db)):
    query = select(Connection)
    if conn_type:
        query = query.where(Connection.conn_type == conn_type)
    result = await db.execute(query.order_by(Connection.name))
    return result.scalars().all()


@router.get("/{conn_id}", response_model=ConnectionOut)
async def get_connection(conn_id: int, db: AsyncSession = Depends(get_db)):
    conn = await db.get(Connection, conn_id)
    if not conn:
        raise HTTPException(status_code=404, detail="Connection not found")
    return conn


@router.post("", response_model=ConnectionOut, status_code=201)
async def create_connection(data: ConnectionCreate, db: AsyncSession = Depends(get_db)):
    conn = Connection(**data.model_dump())
    db.add(conn)
    await db.commit()
    await db.refresh(conn)
    return conn


@router.put("/{conn_id}", response_model=ConnectionOut)
async def update_connection(conn_id: int, data: ConnectionUpdate, db: AsyncSession = Depends(get_db)):
    conn = await db.get(Connection, conn_id)
    if not conn:
        raise HTTPException(status_code=404, detail="Connection not found")
    for field, value in data.model_dump(exclude_none=True).items():
        setattr(conn, field, value)
    conn.updated_at = datetime.utcnow()
    await db.commit()
    await db.refresh(conn)
    return conn


@router.delete("/{conn_id}", status_code=204)
async def delete_connection(conn_id: int, db: AsyncSession = Depends(get_db)):
    conn = await db.get(Connection, conn_id)
    if not conn:
        raise HTTPException(status_code=404, detail="Connection not found")
    await db.delete(conn)
    await db.commit()


@router.post("/{conn_id}/test")
async def test_connection(conn_id: int, db: AsyncSession = Depends(get_db)):
    conn = await db.get(Connection, conn_id)
    if not conn:
        raise HTTPException(status_code=404, detail="Connection not found")
    config = {
        "host": conn.host,
        "port": conn.port,
        "database": conn.database,
        "username": conn.username,
        "password": conn.password,
        "extra_params": conn.extra_params or {},
    }
    try:
        connector = get_connector(conn.conn_type, config)
        result = connector.test_connection()
        return result
    except Exception as e:
        return {"success": False, "message": str(e)}
