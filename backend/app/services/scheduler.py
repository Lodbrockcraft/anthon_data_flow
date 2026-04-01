from datetime import datetime
from typing import Optional
from apscheduler.schedulers.asyncio import AsyncIOScheduler
from apscheduler.triggers.cron import CronTrigger
from croniter import croniter
from loguru import logger
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, update

from ..database import AsyncSessionLocal
from ..models.dag import DAG, DAGRun, DAGTask
from ..models.pipeline import Pipeline


scheduler = AsyncIOScheduler(timezone="UTC")


async def run_dag(dag_id: int):
    """Execute a DAG run - creates tasks and runs them in dependency order."""
    async with AsyncSessionLocal() as db:
        result = await db.execute(select(DAG).where(DAG.id == dag_id))
        dag = result.scalar_one_or_none()
        if not dag or not dag.is_active:
            return

        run = DAGRun(
            dag_id=dag_id,
            status="running",
            start_time=datetime.utcnow(),
            triggered_by="scheduler",
        )
        db.add(run)
        await db.commit()
        await db.refresh(run)
        log_lines = [f"[{datetime.utcnow()}] DAG run started: {dag.name}"]

        try:
            definition = dag.dag_definition or {"nodes": [], "edges": []}
            nodes = definition.get("nodes", [])
            edges = definition.get("edges", [])

            # Build dependency map
            deps = {node["id"]: [] for node in nodes}
            for edge in edges:
                target = edge.get("target")
                source = edge.get("source")
                if target and source:
                    deps[target].append(source)

            # Topological sort
            completed = set()
            ordered = []
            remaining = list(nodes)
            max_iter = len(nodes) * 2
            iterations = 0
            while remaining and iterations < max_iter:
                for node in list(remaining):
                    node_id = node["id"]
                    if all(d in completed for d in deps[node_id]):
                        ordered.append(node)
                        remaining.remove(node)
                        completed.add(node_id)
                iterations += 1

            # Execute tasks
            for node in ordered:
                task_type = node.get("data", {}).get("task_type", "python")
                task_label = node.get("data", {}).get("label", node["id"])
                log_lines.append(f"[{datetime.utcnow()}] Running task: {task_label} ({task_type})")
                await _execute_task(node, db, log_lines)

            run.status = "success"
            run.end_time = datetime.utcnow()
            log_lines.append(f"[{datetime.utcnow()}] DAG run completed successfully")

            # Update DAG last_run
            await db.execute(
                update(DAG).where(DAG.id == dag_id).values(last_run=datetime.utcnow())
            )

        except Exception as e:
            logger.error(f"DAG {dag_id} run failed: {e}")
            run.status = "failed"
            run.end_time = datetime.utcnow()
            log_lines.append(f"[{datetime.utcnow()}] ERROR: {str(e)}")

        run.log = "\n".join(log_lines)
        await db.commit()


async def _execute_task(node: dict, db: AsyncSession, log_lines: list):
    task_type = node.get("data", {}).get("task_type", "python")
    params = node.get("data", {}).get("params", {})

    if task_type == "python":
        code = params.get("code", "print('Hello from task')")
        import sys, io
        buf = io.StringIO()
        old = sys.stdout
        sys.stdout = buf
        try:
            exec(code, {})
        finally:
            sys.stdout = old
        log_lines.append(buf.getvalue())

    elif task_type == "bash":
        import subprocess
        command = params.get("command", "echo 'Hello'")
        result = subprocess.run(command, shell=True, capture_output=True, text=True, timeout=300)
        log_lines.append(result.stdout)
        if result.returncode != 0:
            raise RuntimeError(f"Bash task failed: {result.stderr}")

    elif task_type == "pipeline":
        pipeline_id = params.get("pipeline_id")
        if pipeline_id:
            from .pipeline_executor import execute_pipeline
            await execute_pipeline(pipeline_id, db)

    elif task_type == "sql":
        from ..connectors import get_connector
        from ..models.connection import Connection
        from sqlalchemy import select as sa_select
        conn_id = params.get("connection_id")
        sql = params.get("sql", "SELECT 1")
        if conn_id:
            c_result = await db.execute(sa_select(Connection).where(Connection.id == conn_id))
            conn = c_result.scalar_one_or_none()
            if conn:
                cfg = {"host": conn.host, "port": conn.port, "database": conn.database,
                       "username": conn.username, "password": conn.password,
                       "extra_params": conn.extra_params or {}}
                connector = get_connector(conn.conn_type, cfg)
                connector.read_data({"query": sql})


async def schedule_dag(dag: DAG):
    """Add or update a DAG schedule."""
    job_id = f"dag_{dag.id}"
    if scheduler.get_job(job_id):
        scheduler.remove_job(job_id)
    if dag.is_active and dag.schedule:
        try:
            trigger = CronTrigger.from_crontab(dag.schedule)
            scheduler.add_job(run_dag, trigger, args=[dag.id], id=job_id, replace_existing=True)
            if croniter.is_valid(dag.schedule):
                ci = croniter(dag.schedule, datetime.utcnow())
                next_run = ci.get_next(datetime)
                logger.info(f"DAG {dag.id} scheduled. Next run: {next_run}")
        except Exception as e:
            logger.warning(f"Could not schedule DAG {dag.id}: {e}")


async def unschedule_dag(dag_id: int):
    job_id = f"dag_{dag_id}"
    if scheduler.get_job(job_id):
        scheduler.remove_job(job_id)
        logger.info(f"DAG {dag_id} unscheduled")


async def load_all_dags():
    """Load and schedule all active DAGs from the database."""
    async with AsyncSessionLocal() as db:
        result = await db.execute(select(DAG).where(DAG.is_active == True))
        dags = result.scalars().all()
        for dag in dags:
            await schedule_dag(dag)
        logger.info(f"Loaded {len(dags)} DAGs")


def start_scheduler():
    if not scheduler.running:
        scheduler.start()
        logger.info("APScheduler started")


def stop_scheduler():
    if scheduler.running:
        scheduler.shutdown()
        logger.info("APScheduler stopped")
