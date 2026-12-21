# Synthetic transaction data

The generator uses the existing product catalog as its source of truth. Export the 36 products from StockFlow to `data/source/products.json`; each row must contain either `product_id` or `id`, plus selling and cost prices (`selling_price`/`cost_price` or `unit_price`/`unit_cost`).

The generator creates a coherent history rather than unrelated random rows:

- sales reduce stock;
- replenishment purchase orders increase stock;
- paid orders create cash inflow;
- supplier receipts create cash outflow;
- payment fees, refunds, and monthly operating expenses affect cashflow;
- all random choices are reproducible with `--seed`.

Example:

```powershell
python -m stockflow_data.cli generate-data --months 12 --customers 2000 --orders-per-day 35 --seed 42
```

Generated datasets are written to `data/source/` and can then be extracted into the Bronze layer. The existing `products.json` file is never overwritten.
