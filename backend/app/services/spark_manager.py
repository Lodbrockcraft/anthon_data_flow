from typing import Any, Dict, Optional
from loguru import logger
from ..config import settings


class SparkManager:
    _local_session = None

    @classmethod
    def get_local_spark(cls, config: Dict[str, Any] = None):
        """Get or create a local SparkSession."""
        try:
            from pyspark.sql import SparkSession
            if cls._local_session is None or cls._local_session._sc._jvm is None:
                cfg = config or {}
                builder = (
                    SparkSession.builder
                    .appName(cfg.get("app_name", "AnthonDataFlow"))
                    .master(cfg.get("master", "local[*]"))
                    .config("spark.driver.memory", cfg.get("driver_memory", "2g"))
                    .config("spark.executor.memory", cfg.get("executor_memory", "2g"))
                    .config("spark.sql.adaptive.enabled", "true")
                )
                for key, val in cfg.get("extra_configs", {}).items():
                    builder = builder.config(key, val)
                cls._local_session = builder.getOrCreate()
                cls._local_session.sparkContext.setLogLevel("WARN")
                logger.info("Local Spark session created")
            return cls._local_session
        except Exception as e:
            logger.error(f"Failed to create local Spark session: {e}")
            raise

    @classmethod
    def get_databricks_spark(cls, config: Dict[str, Any]):
        """Connect to Databricks cluster and return a remote SparkSession proxy."""
        try:
            from databricks.sdk import WorkspaceClient
            host = config.get("host") or settings.DATABRICKS_HOST
            token = config.get("token") or settings.DATABRICKS_TOKEN
            cluster_id = config.get("cluster_id") or settings.DATABRICKS_CLUSTER_ID
            client = WorkspaceClient(host=host, token=token)
            # Ensure cluster is running
            cluster_info = client.clusters.get(cluster_id)
            state = cluster_info.state.value if cluster_info.state else "UNKNOWN"
            if state not in ("RUNNING",):
                logger.info(f"Starting Databricks cluster {cluster_id}...")
                client.clusters.start(cluster_id)
                client.clusters.wait_get_cluster_running(cluster_id)
            logger.info(f"Connected to Databricks cluster: {cluster_id}")
            return client, cluster_id
        except Exception as e:
            logger.error(f"Failed to connect to Databricks: {e}")
            raise

    @classmethod
    def submit_databricks_job(cls, config: Dict[str, Any], script_content: str) -> Dict[str, Any]:
        """Submit a Python script to Databricks as a job run."""
        try:
            from databricks.sdk import WorkspaceClient
            from databricks.sdk.service.jobs import SparkPythonTask, RunNow
            host = config.get("host") or settings.DATABRICKS_HOST
            token = config.get("token") or settings.DATABRICKS_TOKEN
            cluster_id = config.get("cluster_id") or settings.DATABRICKS_CLUSTER_ID
            client = WorkspaceClient(host=host, token=token)
            # Upload script to DBFS
            import base64
            script_b64 = base64.b64encode(script_content.encode()).decode()
            dbfs_path = f"/tmp/anthon_flow_{id(script_content)}.py"
            client.dbfs.put(dbfs_path, contents=script_b64, overwrite=True)
            run = client.jobs.submit(
                run_name="AnthonDataFlow_Run",
                existing_cluster_id=cluster_id,
                spark_python_task=SparkPythonTask(python_file=f"dbfs:{dbfs_path}"),
            )
            return {"run_id": run.run_id, "status": "submitted"}
        except Exception as e:
            logger.error(f"Failed to submit Databricks job: {e}")
            raise

    @classmethod
    def get_cluster_status(cls, cluster_type: str, config: Dict[str, Any]) -> str:
        """Get the status of a cluster."""
        if cluster_type == "local":
            try:
                from pyspark.sql import SparkSession
                active = SparkSession.getActiveSession()
                return "running" if active else "stopped"
            except Exception:
                return "stopped"
        elif cluster_type == "databricks":
            try:
                from databricks.sdk import WorkspaceClient
                host = config.get("host") or settings.DATABRICKS_HOST
                token = config.get("token") or settings.DATABRICKS_TOKEN
                cluster_id = config.get("cluster_id") or settings.DATABRICKS_CLUSTER_ID
                client = WorkspaceClient(host=host, token=token)
                info = client.clusters.get(cluster_id)
                state = info.state.value.lower() if info.state else "unknown"
                return state
            except Exception:
                return "unknown"
        return "unknown"

    @classmethod
    def stop_local_spark(cls):
        """Stop the local Spark session."""
        if cls._local_session:
            cls._local_session.stop()
            cls._local_session = None
            logger.info("Local Spark session stopped")


spark_manager = SparkManager()
