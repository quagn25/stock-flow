import json
import shutil
from datetime import UTC, datetime

import duckdb
import pandas as pd

from .config import BRONZE_DIR, SILVER_DIR, SOURCE_DIR, WAREHOUSE_PATH

CORE_TABLES = ["products", "customers", "orders", "order_items", "inventory"]
OPTIONAL_TABLES = [
    "payments",
    "refunds",
    "purchase_orders",
    "purchase_order_items",
    "inventory_transactions",
    "cash_transactions",
]


def available_tables() -> list[str]:
    return [table for table in CORE_TABLES + OPTIONAL_TABLES if (SOURCE_DIR / f"{table}.json").exists()]


def extract() -> str:
    run_id = datetime.now(UTC).strftime("%Y%m%dT%H%M%SZ")
    target = BRONZE_DIR / run_id
    target.mkdir(parents=True, exist_ok=True)
    for table in available_tables():
        shutil.copy2(SOURCE_DIR / f"{table}.json", target / f"{table}.json")
    (BRONZE_DIR / "_latest").write_text(run_id, encoding="utf-8")
    return run_id


def transform() -> None:
    run_id = (BRONZE_DIR / "_latest").read_text(encoding="utf-8").strip()
    source = BRONZE_DIR / run_id
    SILVER_DIR.mkdir(parents=True, exist_ok=True)
    for table in available_tables():
        rows = json.loads((source / f"{table}.json").read_text(encoding="utf-8"))
        frame = pd.DataFrame(rows)
        for column in frame.columns:
            if column.endswith("_date"):
                frame[column] = pd.to_datetime(frame[column]).dt.date
        frame.to_parquet(SILVER_DIR / f"{table}.parquet", index=False)


def load() -> None:
    WAREHOUSE_PATH.parent.mkdir(parents=True, exist_ok=True)
    con = duckdb.connect(str(WAREHOUSE_PATH))
    try:
        for table in available_tables():
            path = (SILVER_DIR / f"{table}.parquet").as_posix()
            con.execute(f"CREATE OR REPLACE TABLE silver_{table} AS SELECT * FROM read_parquet(?)", [path])
        con.execute("""
            CREATE OR REPLACE TABLE mart_daily_sales AS
            SELECT o.order_date, COUNT(DISTINCT o.order_id) AS orders,
                   SUM(i.quantity) AS units_sold, ROUND(SUM(i.quantity * i.unit_price), 2) AS revenue
            FROM silver_orders o JOIN silver_order_items i USING (order_id)
            WHERE o.status = 'completed' AND o.payment_status = 'paid'
            GROUP BY o.order_date ORDER BY o.order_date
        """)
        con.execute("""
            CREATE OR REPLACE TABLE mart_customer_ltv AS
            SELECT c.customer_id, c.name, c.segment, COUNT(DISTINCT o.order_id) AS orders,
                   ROUND(COALESCE(SUM(o.order_total), 0), 2) AS lifetime_value,
                   MAX(o.order_date) AS last_order_date
            FROM silver_customers c LEFT JOIN silver_orders o ON c.customer_id = o.customer_id
            GROUP BY ALL ORDER BY lifetime_value DESC
        """)
        con.execute("""
            CREATE OR REPLACE TABLE mart_inventory_health AS
            SELECT p.product_id, p.sku, p.category, i.on_hand, p.reorder_level,
                   CASE WHEN i.on_hand <= p.reorder_level THEN 'reorder' ELSE 'healthy' END AS stock_status
            FROM silver_products p JOIN silver_inventory i USING (product_id)
        """)
        if "cash_transactions" in available_tables():
            con.execute("""
                CREATE OR REPLACE TABLE mart_cashflow AS
                SELECT transaction_date, type, ROUND(SUM(amount), 2) AS net_amount,
                       COUNT(*) AS transaction_count
                FROM silver_cash_transactions
                GROUP BY transaction_date, type
                ORDER BY transaction_date, type
            """)
        if "inventory_transactions" in available_tables():
            con.execute("""
                CREATE OR REPLACE TABLE mart_inventory_movements AS
                SELECT transaction_date, type, product_id,
                       SUM(quantity_change) AS quantity_change,
                       MAX(quantity_after) AS quantity_after
                FROM silver_inventory_transactions
                GROUP BY transaction_date, type, product_id
                ORDER BY transaction_date, product_id
            """)
    finally:
        con.close()


def run() -> str:
    run_id = extract()
    transform()
    load()
    return run_id
