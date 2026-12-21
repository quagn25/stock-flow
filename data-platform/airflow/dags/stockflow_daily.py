"""Reference Airflow orchestration for production deployment."""
from datetime import datetime

from airflow import DAG
from airflow.operators.bash import BashOperator

with DAG("stockflow_daily", start_date=datetime(2026, 1, 1), schedule="@daily", catchup=False) as dag:
    run_pipeline = BashOperator(
        task_id="run_stockflow_pipeline",
        bash_command="cd /opt/stockflow/data-platform && python -m stockflow_data.cli run",
    )
