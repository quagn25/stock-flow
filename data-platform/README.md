# StockFlow Data Platform

Production-style data engineering portfolio project built around the StockFlow retail domain.

## What this demonstrates

- Batch ETL/ELT from operational-style CSV/JSON sources
- Bronze (immutable raw files), Silver (cleaned Parquet), and Gold (analytics marts)
- DuckDB as a local analytical warehouse
- Incremental loads with a watermark
- Data quality checks with clear failure messages
- Reproducible orchestration through a small pipeline CLI and an Airflow DAG
- Tests, documentation, and CI-friendly commands

## Architecture

```text
source files / API export
          |
          v
   extract -> data/bronze (raw)
          |
          v
 transform -> data/silver (typed Parquet)
          |
          v
    load -> data/warehouse/stockflow.duckdb
          |
          v
      marts: daily_sales, customer_ltv, inventory_health
```

The design is intentionally local-first: it runs on a laptop without cloud credentials, while the storage boundaries map cleanly to S3/GCS + a cloud warehouse in production.

## Quick start

```powershell
cd data-platform
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -e ".[dev]"
python -m stockflow_data.cli run --seed
python -m stockflow_data.cli report
pytest
```

The first run creates deterministic sample data under `data/` and the DuckDB warehouse. The pipeline is safe to rerun: the warehouse tables are rebuilt from the current silver snapshot, while the raw layer remains auditable.

To generate a larger transaction history from an existing product catalog, put your 36 products in `data/source/products.json` and run:

```powershell
python -m stockflow_data.cli generate-data --months 12 --customers 2000 --orders-per-day 35 --seed 42
```

The generator does not modify the product catalog. It creates customers, orders, payments, refunds, purchase orders, inventory movements, and cash transactions that reference those products. When these optional datasets exist, the pipeline also creates `mart_cashflow` and `mart_inventory_movements`.

## Data contracts

Source contracts are documented in [`docs/data-contracts.md`](docs/data-contracts.md). The most important rules are: IDs are non-null, order totals are non-negative, order item totals reconcile to the order, and stock cannot be negative.

## Production evolution

1. Replace the file extractor with CDC from MySQL using Debezium/Kafka.
2. Store bronze/silver Parquet in object storage and partition by ingestion date.
3. Run the same transformations through Airflow on Kubernetes.
4. Replace DuckDB with a warehouse such as BigQuery/Snowflake/Redshift.
5. Add Great Expectations or Soda, OpenLineage, Prometheus, and a BI layer.

See [`docs/architecture.md`](docs/architecture.md) and [`docs/runbook.md`](docs/runbook.md) for operational details.

CI is defined in the repository workflow at `.github/workflows/data-platform-ci.yml`.
