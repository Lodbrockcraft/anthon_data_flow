from typing import List, Optional, Dict, Any
from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from datetime import datetime

from ..database import get_db
from ..models.spark_cluster import SparkCluster
from ..services.spark_manager import SparkManager

router = APIRouter(prefix="/spark", tags=["spark"])


class ClusterCreate(BaseModel):
    name: str
    cluster_type: str  # local/databricks/synapse
    config: Optional[Dict[str, Any]] = {}
    is_default: bool = False


class ClusterOut(BaseModel):
    id: int
    name: str
    cluster_type: str
    config: Optional[Dict[str, Any]]
    status: str
    is_default: bool
    created_at: datetime

    class Config:
        from_attributes = True


@router.get("/clusters", response_model=List[ClusterOut])
async def get_clusters(db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(SparkCluster).order_by(SparkCluster.name))
    return result.scalars().all()


@router.post("/clusters", response_model=ClusterOut, status_code=201)
async def create_cluster(data: ClusterCreate, db: AsyncSession = Depends(get_db)):
    if data.is_default:
        # Unset other defaults
        result = await db.execute(select(SparkCluster).where(SparkCluster.is_default == True))
        for c in result.scalars().all():
            c.is_default = False
    cluster = SparkCluster(**data.model_dump())
    db.add(cluster)
    await db.commit()
    await db.refresh(cluster)
    return cluster


@router.post("/clusters/{cluster_id}/start")
async def start_cluster(cluster_id: int, db: AsyncSession = Depends(get_db)):
    cluster = await db.get(SparkCluster, cluster_id)
    if not cluster:
        raise HTTPException(status_code=404, detail="Cluster not found")
    try:
        if cluster.cluster_type == "local":
            SparkManager.get_local_spark(cluster.config or {})
            cluster.status = "running"
        elif cluster.cluster_type == "databricks":
            SparkManager.get_databricks_spark(cluster.config or {})
            cluster.status = "running"
        cluster.updated_at = datetime.utcnow()
        await db.commit()
        return {"message": f"Cluster '{cluster.name}' started", "status": "running"}
    except Exception as e:
        cluster.status = "error"
        await db.commit()
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/clusters/{cluster_id}/stop")
async def stop_cluster(cluster_id: int, db: AsyncSession = Depends(get_db)):
    cluster = await db.get(SparkCluster, cluster_id)
    if not cluster:
        raise HTTPException(status_code=404, detail="Cluster not found")
    if cluster.cluster_type == "local":
        SparkManager.stop_local_spark()
    cluster.status = "stopped"
    cluster.updated_at = datetime.utcnow()
    await db.commit()
    return {"message": f"Cluster '{cluster.name}' stopped", "status": "stopped"}


@router.get("/clusters/{cluster_id}/status")
async def get_cluster_status(cluster_id: int, db: AsyncSession = Depends(get_db)):
    cluster = await db.get(SparkCluster, cluster_id)
    if not cluster:
        raise HTTPException(status_code=404, detail="Cluster not found")
    status = SparkManager.get_cluster_status(cluster.cluster_type, cluster.config or {})
    cluster.status = status
    await db.commit()
    return {"cluster_id": cluster_id, "status": status}


@router.delete("/clusters/{cluster_id}", status_code=204)
async def delete_cluster(cluster_id: int, db: AsyncSession = Depends(get_db)):
    cluster = await db.get(SparkCluster, cluster_id)
    if not cluster:
        raise HTTPException(status_code=404, detail="Cluster not found")
    await db.delete(cluster)
    await db.commit()
