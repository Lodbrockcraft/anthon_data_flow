from typing import Any, Dict, Optional
from datetime import datetime
import pandas as pd
from loguru import logger
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, update

from ..models.pipeline import Pipeline, PipelineRun
from ..models.connection import Connection
from ..connectors import get_connector


def _connection_to_config(conn: Connection) -> Dict[str, Any]:
    return {
        "host": conn.host,
        "port": conn.port,
        "database": conn.database,
        "username": conn.username,
        "password": conn.password,
        "extra_params": conn.extra_params or {},
    }


def apply_transformations(df: pd.DataFrame, transformations: list) -> pd.DataFrame:
    for t in transformations or []:
        t_type = t.get("type")
        if t_type == "rename":
            df = df.rename(columns={t["from"]: t["to"]})
        elif t_type == "cast":
            col = t.get("column")
            dtype = t.get("dtype")
            if col in df.columns:
                try:
                    df[col] = df[col].astype(dtype)
                except Exception:
                    pass
        elif t_type == "filter":
            col = t.get("column")
            op = t.get("operator", "==")
            val = t.get("value")
            if col in df.columns:
                if op == "==":
                    df = df[df[col] == val]
                elif op == "!=":
                    df = df[df[col] != val]
                elif op == ">":
                    df = df[df[col] > val]
                elif op == "<":
                    df = df[df[col] < val]
        elif t_type == "drop_column":
            col = t.get("column")
            if col in df.columns:
                df = df.drop(columns=[col])
        elif t_type == "add_column":
            col = t.get("column")
            value = t.get("value")
            df[col] = value
        elif t_type == "fill_null":
            col = t.get("column")
            value = t.get("value")
            if col in df.columns:
                df[col] = df[col].fillna(value)
    return df


def apply_mapping(df: pd.DataFrame, mapping: list) -> pd.DataFrame:
    if not mapping:
        return df
    col_map = {m["source"]: m["destination"] for m in mapping if m.get("source") and m.get("destination")}
    if col_map:
        df = df[[c for c in col_map.keys() if c in df.columns]]
        df = df.rename(columns=col_map)
    return df


async def execute_pipeline(pipeline_id: int, db: AsyncSession) -> Dict[str, Any]:
    result = await db.execute(select(Pipeline).where(Pipeline.id == pipeline_id))
    pipeline = result.scalar_one_or_none()
    if not pipeline:
        raise ValueError(f"Pipeline {pipeline_id} not found")

    run = PipelineRun(
        pipeline_id=pipeline_id,
        status="running",
        start_time=datetime.utcnow(),
    )
    db.add(run)
    await db.commit()
    await db.refresh(run)

    log_lines = []

    try:
        # Load source connection
        src_result = await db.execute(
            select(Connection).where(Connection.id == pipeline.source_connection_id)
        )
        src_conn = src_result.scalar_one_or_none()

        # Load destination connection
        dst_result = await db.execute(
            select(Connection).where(Connection.id == pipeline.destination_connection_id)
        )
        dst_conn = dst_result.scalar_one_or_none()

        if not src_conn or not dst_conn:
            raise ValueError("Source or destination connection not found")

        log_lines.append(f"[{datetime.utcnow()}] Extracting data from {src_conn.name}...")
        src_connector = get_connector(pipeline.source_type, _connection_to_config(src_conn))
        df = src_connector.read_data(pipeline.source_config or {})
        rows_read = len(df)
        log_lines.append(f"[{datetime.utcnow()}] Read {rows_read} rows")

        df = apply_transformations(df, pipeline.transformations)
        df = apply_mapping(df, pipeline.mapping)

        log_lines.append(f"[{datetime.utcnow()}] Loading data to {dst_conn.name}...")
        dst_connector = get_connector(pipeline.destination_type, _connection_to_config(dst_conn))
        write_result = dst_connector.write_data(df, pipeline.destination_config or {})
        rows_written = write_result.get("rows_written", len(df))
        log_lines.append(f"[{datetime.utcnow()}] Written {rows_written} rows. Done.")

        run.status = "success"
        run.rows_read = rows_read
        run.rows_written = rows_written
        run.end_time = datetime.utcnow()
        run.log = "\n".join(log_lines)
        await db.commit()
        return {"status": "success", "rows_read": rows_read, "rows_written": rows_written}

    except Exception as e:
        logger.error(f"Pipeline {pipeline_id} failed: {e}")
        log_lines.append(f"[{datetime.utcnow()}] ERROR: {str(e)}")
        run.status = "failed"
        run.error_message = str(e)
        run.end_time = datetime.utcnow()
        run.log = "\n".join(log_lines)
        await db.commit()
        raise


async def preview_pipeline(pipeline_id: int, db: AsyncSession, limit: int = 100) -> Dict[str, Any]:
    result = await db.execute(select(Pipeline).where(Pipeline.id == pipeline_id))
    pipeline = result.scalar_one_or_none()
    if not pipeline:
        raise ValueError(f"Pipeline {pipeline_id} not found")

    src_result = await db.execute(
        select(Connection).where(Connection.id == pipeline.source_connection_id)
    )
    src_conn = src_result.scalar_one_or_none()
    if not src_conn:
        raise ValueError("Source connection not found")

    src_config = dict(pipeline.source_config or {})
    src_config["limit"] = limit
    connector = get_connector(pipeline.source_type, _connection_to_config(src_conn))
    df = connector.read_data(src_config)
    df = apply_transformations(df, pipeline.transformations)
    df = apply_mapping(df, pipeline.mapping)
    return {
        "columns": list(df.columns),
        "rows": df.head(limit).to_dict(orient="records"),
        "total_rows": len(df),
    }
