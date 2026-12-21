import json
from datetime import date, timedelta

from .config import SOURCE_DIR


def create_seed_data() -> None:
    SOURCE_DIR.mkdir(parents=True, exist_ok=True)
    products = [
        # Beverage
        {"product_id": "P100", "sku": "COFFEE-250", "name": "Arabica Coffee 250g", "category": "Beverage", "unit_cost": 4.0, "unit_price": 8.5, "reorder_level": 20},
        {"product_id": "P110", "sku": "COFFEE-500", "name": "Robusta Coffee 500g", "category": "Beverage", "unit_cost": 6.5, "unit_price": 13.0, "reorder_level": 18},
        {"product_id": "P200", "sku": "TEA-100", "name": "Jasmine Tea 100g", "category": "Beverage", "unit_cost": 2.5, "unit_price": 6.0, "reorder_level": 15},
        {"product_id": "P210", "sku": "MATCHA-50", "name": "Ceremonial Matcha 50g", "category": "Beverage", "unit_cost": 7.0, "unit_price": 16.0, "reorder_level": 12},
        # Accessories
        {"product_id": "P300", "sku": "MUG-001", "name": "Ceramic Coffee Mug", "category": "Accessories", "unit_cost": 3.0, "unit_price": 12.0, "reorder_level": 10},
        {"product_id": "P310", "sku": "TUMBLER-500", "name": "Stainless Tumbler 500ml", "category": "Accessories", "unit_cost": 8.0, "unit_price": 22.0, "reorder_level": 12},
        {"product_id": "P320", "sku": "FILTER-100", "name": "Paper Coffee Filters", "category": "Accessories", "unit_cost": 1.5, "unit_price": 5.0, "reorder_level": 25},
        # Equipment
        {"product_id": "P400", "sku": "FRENCH-PRESS", "name": "French Press 350ml", "category": "Equipment", "unit_cost": 12.0, "unit_price": 29.0, "reorder_level": 8},
        {"product_id": "P410", "sku": "HAND-GRINDER", "name": "Manual Coffee Grinder", "category": "Equipment", "unit_cost": 25.0, "unit_price": 55.0, "reorder_level": 6},
        {"product_id": "P420", "sku": "SCALE-001", "name": "Digital Coffee Scale", "category": "Equipment", "unit_cost": 18.0, "unit_price": 42.0, "reorder_level": 5},
        # Gift sets
        {"product_id": "P500", "sku": "GIFT-STARTER", "name": "Coffee Starter Gift Set", "category": "Gift Set", "unit_cost": 18.0, "unit_price": 39.0, "reorder_level": 7},
        {"product_id": "P510", "sku": "GIFT-PREMIUM", "name": "Premium Coffee Gift Set", "category": "Gift Set", "unit_cost": 35.0, "unit_price": 79.0, "reorder_level": 5},
    ]
    orders = []
    items = []
    customers = [{"customer_id": "C001", "name": "An Nguyen", "segment": "loyal"}, {"customer_id": "C002", "name": "Binh Tran", "segment": "new"}]
    product_by_id = {product["product_id"]: product for product in products}
    order_products = ["P100", "P200", "P300", "P400", "P500", "P110", "P310", "P210"]
    for i in range(1, 25):
        oid = f"O{i:03d}"
        day = date(2026, 1, 1) + timedelta(days=i % 4)
        cid = customers[i % 2]["customer_id"]
        pid = order_products[(i - 1) % len(order_products)]
        qty = (i % 3) + 1
        price = product_by_id[pid]["unit_price"]
        orders.append({"order_id": oid, "customer_id": cid, "order_date": day.isoformat(), "status": "completed", "payment_status": "paid", "order_total": qty * price})
        items.append({"order_id": oid, "product_id": pid, "quantity": qty, "unit_price": price})
    stock = [
        {"product_id": product["product_id"], "on_hand": product["reorder_level"] + 12 - (index % 9)}
        for index, product in enumerate(products)
    ]
    for name, rows in [("products.json", products), ("customers.json", customers), ("orders.json", orders), ("order_items.json", items), ("inventory.json", stock)]:
        (SOURCE_DIR / name).write_text(json.dumps(rows, indent=2), encoding="utf-8")
