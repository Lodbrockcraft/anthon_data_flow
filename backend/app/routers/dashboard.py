from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, desc
from datetime import datetime, timedelta

from ..database import get_db
from ..models.dag import DAG, DAGRun
from ..models.pipeline import Pipeline, PipelineRun
from ..models.notebook import Notebook, NotebookRun
from ..models.python_file import PythonFile, PythonFileRun
from ..models.spark_cluster import SparkCluster

router = APIRouter(prefix="/dashboard", tags=["dashboard"])


@router.get("/stats")
async def get_stats(db: AsyncSession = Depends(get_db)):
    # Counts
    dag_count = (await db.execute(select(func.count(DAG.id)))).scalar()
    pipeline_count = (await db.execute(select(func.count(Pipeline.id)))).scalar()
    notebook_count = (await db.execute(select(func.count(Notebook.id)))).scalar()
    python_file_count = (await db.execute(select(func.count(PythonFile.id)))).scalar()
    active_dags = (await db.execute(select(func.count(DAG.id)).where(DAG.is_active == True))).scalar()

    # Recent DAG runs
    recent_dag_runs = (await db.execute(
        select(DAGRun).order_by(DAGRun.start_time.desc()).limit(5)
    )).scalars().all()

    # Recent pipeline runs
    recent_pipeline_runs = (await db.execute(
        select(PipelineRun).order_by(PipelineRun.start_time.desc()).limit(5)
    )).scalars().all()

    # Success rate (last 30 days)
    since = datetime.utcnow() - timedelta(days=30)
    total_runs = (await db.execute(
        select(func.count(DAGRun.id)).where(DAGRun.start_time >= since)
    )).scalar() or 0
    success_runs = (await db.execute(
        select(func.count(DAGRun.id)).where(DAGRun.start_time >= since, DAGRun.status == "success")
    )).scalar() or 0
    success_rate = round((success_runs / total_runs * 100) if total_runs > 0 else 0, 1)

    # Recent activity (combined)
    activity = []
    for run in recent_dag_runs:
        dag = await db.get(DAG, run.dag_id)
        activity.append({
            "type": "dag",
            "name": dag.name if dag else f"DAG #{run.dag_id}",
            "status": run.status,
            "start_time": run.start_time,
            "end_time": run.end_time,
        })
    for run in recent_pipeline_runs:
        pipeline = await db.get(Pipeline, run.pipeline_id)
        activity.append({
            "type": "pipeline",
            "name": pipeline.name if pipeline else f"Pipeline #{run.pipeline_id}",
            "status": run.status,
            "start_time": run.start_time,
            "end_time": run.end_time,
        })
    activity.sort(key=lambda x: x["start_time"] or datetime.min, reverse=True)

    return {
        "counts": {
            "dags": dag_count,
            "active_dags": active_dags,
            "pipelines": pipeline_count,
            "notebooks": notebook_count,
            "python_files": python_file_count,
        },
        "success_rate": success_rate,
        "total_runs_30d": total_runs,
        "recent_activity": activity[:10],
    }
