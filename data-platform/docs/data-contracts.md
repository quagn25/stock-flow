# Data contracts

| Dataset | Grain | Required fields | Key rules |
|---|---|---|---|
| products | one row per product | product_id, sku, unit_price | price and cost are non-negative |
| customers | one row per customer | customer_id | customer_id is unique |
| orders | one row per order | order_id, customer_id, order_date | total is non-negative |
| order_items | one row per order/product | order_id, product_id, quantity | quantity is positive |
| inventory | one row per product | product_id, on_hand | on_hand is non-negative |

Schema changes should be additive where possible. Breaking changes require updating this contract, tests, and the migration note in the pull request.
