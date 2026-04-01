from typing import Any, Dict, List
from datetime import datetime
import sys
import io
import traceback
from loguru import logger
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from ..models.notebook import Notebook, NotebookRun
from ..models.python_file import PythonFile, PythonFileRun
from ..models.spark_cluster import SparkCluster
from .spark_manager import SparkManager


def execute_python_cell(source: str, context: Dict[str, Any]) -> Dict[str, Any]:
    """Execute a single Python cell and return output."""
    stdout_capture = io.StringIO()
    stderr_capture = io.StringIO()
    old_stdout = sys.stdout
    old_stderr = sys.stderr
    sys.stdout = stdout_capture
    sys.stderr = stderr_capture
    result = None
    error = None
    try:
        exec(compile(source, "<notebook>", "exec"), context)
        output = stdout_capture.getvalue()
    except Exception:
        error = traceback.format_exc()
        output = stdout_capture.getvalue()
    finally:
        sys.stdout = old_stdout
        sys.stderr = old_stderr
    return {
        "output": output,
        "error": error,
        "type": "error" if error else "text",
    }


async def execute_notebook(notebook_id: int, db: AsyncSession, cluster_id: int = None) -> Dict[str, Any]:
    result = await db.execute(select(Notebook).where(Notebook.id == notebook_id))
    notebook = result.scalar_one_or_none()
    if not notebook:
        raise ValueError(f"Notebook {notebook_id} not found")

    run = NotebookRun(
        notebook_id=notebook_id,
        status="running",
        start_time=datetime.utcnow(),
    )
    db.add(run)
    await db.commit()
    await db.refresh(run)

    cells = (notebook.content or {}).get("cells", [])
    cell_outputs = []
    execution_context = {"__name__": "__main__"}

    if notebook.kernel == "spark" or (cluster_id and notebook.kernel == "spark"):
        try:
            cluster = None
            if cluster_id:
                c_result = await db.execute(select(SparkCluster).where(SparkCluster.id == cluster_id))
                cluster = c_result.scalar_one_or_none()
            cluster_type = cluster.cluster_type if cluster else "local"
            cluster_cfg = cluster.config if cluster else {}
            if cluster_type == "local":
                spark = SparkManager.get_local_spark(cluster_cfg)
                execution_context["spark"] = spark
                execution_context["sc"] = spark.sparkContext
        except Exception as e:
            logger.warning(f"Could not init Spark for notebook: {e}. Falling back to Python.")

    try:
        for i, cell in enumerate(cells):
            if cell.get("cell_type") == "markdown":
                cell_outputs.append({"cell_index": i, "type": "markdown", "output": cell.get("source", "")})
                continue
            source = cell.get("source", "")
            if not source.strip():
                cell_outputs.append({"cell_index": i, "type": "text", "output": ""})
                continue
            cell_result = execute_python_cell(source, execution_context)
            cell_outputs.append({"cell_index": i, **cell_result})
            if cell_result.get("error"):
                break

        has_error = any(o.get("error") for o in cell_outputs)
        run.status = "failed" if has_error else "success"
        run.output = cell_outputs
        run.end_time = datetime.utcnow()
        if has_error:
            run.error = next((o["error"] for o in cell_outputs if o.get("error")), None)
        await db.commit()
        return {"status": run.status, "output": cell_outputs}

    except Exception as e:
        logger.error(f"Notebook {notebook_id} execution failed: {e}")
        run.status = "failed"
        run.error = str(e)
        run.end_time = datetime.utcnow()
        await db.commit()
        raise


async def execute_python_file(file_id: int, db: AsyncSession) -> Dict[str, Any]:
    result = await db.execute(select(PythonFile).where(PythonFile.id == file_id))
    python_file = result.scalar_one_or_none()
    if not python_file:
        raise ValueError(f"Python file {file_id} not found")

    run = PythonFileRun(
        file_id=file_id,
        status="running",
        start_time=datetime.utcnow(),
    )
    db.add(run)
    await db.commit()
    await db.refresh(run)

    context = {"__name__": "__main__"}
    cell_result = execute_python_cell(python_file.content or "", context)

    run.status = "failed" if cell_result.get("error") else "success"
    run.output = cell_result.get("output", "")
    run.error = cell_result.get("error")
    run.end_time = datetime.utcnow()
    await db.commit()
    return {"status": run.status, "output": run.output, "error": run.error}
