import typer

from . import pipeline, quality, seed
from .config import WAREHOUSE_PATH
from .generator import generate

app = typer.Typer(help="StockFlow local data platform")


@app.command()
def run(seed_data: bool = typer.Option(False, "--seed", help="Create deterministic demo source data first")):
    if seed_data:
        seed.create_seed_data()
    run_id = pipeline.run()
    quality.check()
    typer.echo(f"Pipeline succeeded: {run_id}")


@app.command()
def quality_check():
    results = quality.check()
    typer.echo(f"Quality checks passed: {len(results)}")


@app.command()
def generate_data(
    months: int = typer.Option(12, help="Number of 30-day months to generate"),
    customers: int = typer.Option(2_000, help="Number of synthetic customers"),
    orders_per_day: int = typer.Option(35, help="Average orders per day"),
    seed_value: int = typer.Option(42, "--seed", help="Deterministic random seed"),
):
    """Generate transactions from the existing source product catalog."""
    counts = generate(months=months, customers_count=customers, orders_per_day=orders_per_day, seed=seed_value)
    typer.echo("Synthetic transaction data generated:")
    for name, count in counts.items():
        typer.echo(f"  {name}: {count:,}")


@app.command()
def report():
    import duckdb
    con = duckdb.connect(str(WAREHOUSE_PATH), read_only=True)
    try:
        tables = ["mart_daily_sales", "mart_customer_ltv", "mart_inventory_health"]
        tables.extend(table for table in ["mart_cashflow", "mart_inventory_movements"] if con.execute("SELECT COUNT(*) FROM information_schema.tables WHERE table_name = ?", [table]).fetchone()[0])
        for table in tables:
            typer.echo(f"\n{table}")
            typer.echo(con.execute(f"SELECT * FROM {table}").fetchdf().to_string(index=False))
    finally:
        con.close()


if __name__ == "__main__":
    app()
