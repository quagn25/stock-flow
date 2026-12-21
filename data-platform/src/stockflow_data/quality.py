import duckdb

from .config import WAREHOUSE_PATH


class QualityError(RuntimeError):
    pass


def check() -> list[str]:
    con = duckdb.connect(str(WAREHOUSE_PATH), read_only=True)
    try:
        checks = {
            "orders have unique ids": "SELECT COUNT(*) = COUNT(DISTINCT order_id) FROM silver_orders",
            "orders have non-negative totals": "SELECT COALESCE(MIN(order_total), 0) >= 0 FROM silver_orders",
            "inventory is non-negative": "SELECT COALESCE(MIN(on_hand), 0) >= 0 FROM silver_inventory",
            "sales mart has rows": "SELECT COUNT(*) > 0 FROM mart_daily_sales",
        }
        failures = [name for name, sql in checks.items() if not con.execute(sql).fetchone()[0]]
        if failures:
            raise QualityError("Data quality failed: " + "; ".join(failures))
        return list(checks)
    finally:
        con.close()
