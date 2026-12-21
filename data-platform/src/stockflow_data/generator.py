"""Deterministic synthetic transaction generator for the StockFlow domain.

The product catalog is treated as an external source of truth. This module never
creates or modifies products; it only creates transactions that reference them.
"""

from __future__ import annotations

import json
import random
from datetime import date, timedelta
from pathlib import Path
from typing import Any

from .config import SOURCE_DIR


def _number(value: Any, fallback: float = 0.0) -> float:
    try:
        return float(value)
    except (TypeError, ValueError):
        return fallback


def _product_id(product: dict[str, Any]) -> str:
    value = product.get("product_id", product.get("id"))
    if value is None:
        raise ValueError("Each product must contain product_id or id")
    return str(value)


def load_products(path: Path) -> list[dict[str, Any]]:
    if not path.exists():
        raise FileNotFoundError(
            f"Product catalog not found: {path}. Export your existing products to this file first."
        )
    products = json.loads(path.read_text(encoding="utf-8"))
    if not isinstance(products, list) or not products:
        raise ValueError("Product catalog must be a non-empty JSON array")
    normalized = []
    for product in products:
        normalized.append(
            {
                **product,
                "product_id": _product_id(product),
                "selling_price": _number(product.get("selling_price", product.get("unit_price"))),
                "cost_price": _number(product.get("cost_price", product.get("unit_cost"))),
                "category": product.get("category", "Food"),
            }
        )
    return normalized


def _write_json(output_dir: Path, name: str, rows: list[dict[str, Any]]) -> None:
    (output_dir / name).write_text(json.dumps(rows, indent=2, ensure_ascii=False), encoding="utf-8")


def generate(
    products_path: Path | None = None,
    output_dir: Path | None = None,
    months: int = 12,
    customers_count: int = 2_000,
    orders_per_day: int = 35,
    seed: int = 42,
) -> dict[str, int]:
    """Generate a coherent transaction history from an existing product catalog."""
    if months < 1 or customers_count < 1 or orders_per_day < 1:
        raise ValueError("months, customers_count and orders_per_day must be positive")

    catalog_path = products_path or SOURCE_DIR / "products.json"
    target = output_dir or SOURCE_DIR
    target.mkdir(parents=True, exist_ok=True)
    products = load_products(catalog_path)
    rng = random.Random(seed)

    start = date(2025, 1, 1)
    end = start + timedelta(days=months * 30)
    product_by_id = {_product_id(product): product for product in products}
    product_ids = list(product_by_id)
    weights = [1.0 + (len(product_ids) - index) / len(product_ids) for index in range(len(product_ids))]

    customers = [
        {
            "customer_id": f"C{i:06d}",
            "name": f"Customer {i:06d}",
            "segment": rng.choices(["new", "returning", "loyal"], weights=[45, 40, 15])[0],
            "created_date": (start - timedelta(days=rng.randint(0, 365))).isoformat(),
        }
        for i in range(1, customers_count + 1)
    ]

    orders: list[dict[str, Any]] = []
    order_items: list[dict[str, Any]] = []
    payments: list[dict[str, Any]] = []
    refunds: list[dict[str, Any]] = []
    purchase_orders: list[dict[str, Any]] = []
    purchase_order_items: list[dict[str, Any]] = []
    inventory_transactions: list[dict[str, Any]] = []
    cash_transactions: list[dict[str, Any]] = []
    stock = {product_id: rng.randint(40, 100) for product_id in product_ids}
    order_number = 1
    purchase_number = 1
    transaction_number = 1

    def add_inventory(product_id: str, event_date: date, kind: str, change: int, reference: str, note: str = "") -> None:
        nonlocal transaction_number
        stock[product_id] += change
        if stock[product_id] < 0:
            raise RuntimeError(f"Synthetic stock became negative for product {product_id}")
        inventory_transactions.append(
            {
                "transaction_id": f"IT{transaction_number:08d}",
                "product_id": product_id,
                "transaction_date": event_date.isoformat(),
                "type": kind,
                "quantity_change": change,
                "quantity_after": stock[product_id],
                "reference_id": reference,
                "note": note or None,
            }
        )
        transaction_number += 1

    current = start
    while current < end:
        # Seasonal demand: weekends and year-end are busier than normal days.
        seasonal = 1.35 if current.weekday() >= 5 else 1.0
        if current.month in (11, 12):
            seasonal *= 1.25
        daily_orders = max(1, int(rng.gauss(orders_per_day * seasonal, max(1, orders_per_day * 0.15))))

        # Replenish products before selling when stock reaches the reorder point.
        for product_id, product in product_by_id.items():
            reorder_level = int(product.get("reorder_level", product.get("minimum_stock", 20)))
            if stock[product_id] <= reorder_level:
                quantity = rng.randint(max(30, reorder_level * 2), max(60, reorder_level * 5))
                po_id = f"PO{purchase_number:06d}"
                unit_cost = product["cost_price"]
                total = round(quantity * unit_cost, 2)
                purchase_orders.append(
                    {
                        "purchase_order_id": po_id,
                        "supplier_id": f"S{rng.randint(1, 8):03d}",
                        "status": "received",
                        "order_date": (current - timedelta(days=rng.randint(3, 10))).isoformat(),
                        "received_date": current.isoformat(),
                        "total_amount": total,
                    }
                )
                purchase_order_items.append(
                    {"purchase_order_id": po_id, "product_id": product_id, "quantity": quantity, "unit_cost": unit_cost, "subtotal": total}
                )
                add_inventory(product_id, current, "Import", quantity, po_id, "Replenishment")
                cash_transactions.append(
                    {"cash_transaction_id": f"CT{len(cash_transactions) + 1:08d}", "transaction_date": current.isoformat(), "type": "supplier_payment", "amount": -total, "reference_id": po_id}
                )
                purchase_number += 1

        for _ in range(daily_orders):
            available = [product_id for product_id in product_ids if stock[product_id] > 0]
            if not available:
                continue
            customer = rng.choice(customers)
            selected = rng.choices(available, weights=[weights[product_ids.index(pid)] for pid in available], k=rng.randint(1, min(4, len(available))))
            quantities: dict[str, int] = {}
            for product_id in selected:
                quantities[product_id] = quantities.get(product_id, 0) + rng.randint(1, 3)
            order_id = f"O{order_number:08d}"
            status = rng.choices(["completed", "cancelled", "pending"], weights=[90, 7, 3])[0]
            subtotal = 0.0
            for product_id, quantity in quantities.items():
                product = product_by_id[product_id]
                quantity = min(quantity, stock[product_id])
                if quantity <= 0:
                    continue
                unit_price = product["selling_price"]
                line_total = round(quantity * unit_price, 2)
                subtotal += line_total
                order_items.append({"order_id": order_id, "product_id": product_id, "quantity": quantity, "unit_price": unit_price, "subtotal": line_total})
            if not order_items or not any(item["order_id"] == order_id for item in order_items):
                continue
            shipping_fee = 0.0 if subtotal >= 30 else 3.0
            discount = round(subtotal * rng.choice([0, 0, 0.05, 0.1]), 2)
            total = round(max(0, subtotal + shipping_fee - discount), 2)
            orders.append({"order_id": order_id, "customer_id": customer["customer_id"], "order_date": current.isoformat(), "status": status, "subtotal": round(subtotal, 2), "shipping_fee": shipping_fee, "discount_amount": discount, "order_total": total})

            payment_status = "failed" if status == "cancelled" else rng.choices(["paid", "failed", "pending"], weights=[94, 3, 3])[0]
            payments.append({"payment_id": f"PAY{order_number:08d}", "order_id": order_id, "method": rng.choice(["CashOnDelivery", "BankTransfer", "VNPay", "MoMo"]), "status": payment_status, "amount": total, "paid_date": current.isoformat() if payment_status == "paid" else None})
            if status == "completed":
                for item in [item for item in order_items if item["order_id"] == order_id]:
                    add_inventory(item["product_id"], current, "Sale", -item["quantity"], order_id)
                if payment_status == "paid":
                    cash_transactions.append({"cash_transaction_id": f"CT{len(cash_transactions) + 1:08d}", "transaction_date": current.isoformat(), "type": "customer_payment", "amount": total, "reference_id": order_id})
                    cash_transactions.append({"cash_transaction_id": f"CT{len(cash_transactions) + 1:08d}", "transaction_date": current.isoformat(), "type": "payment_fee", "amount": -round(total * 0.018, 2), "reference_id": order_id})
                    if rng.random() < 0.04:
                        refund_amount = round(total * rng.choice([0.5, 1.0]), 2)
                        refund_date = current + timedelta(days=rng.randint(1, 14))
                        refunds.append({"refund_id": f"RF{order_number:08d}", "order_id": order_id, "refund_date": refund_date.isoformat(), "amount": refund_amount, "reason": rng.choice(["customer_return", "damaged_item", "late_delivery"])})
                        returned_item = next(item for item in order_items if item["order_id"] == order_id)
                        add_inventory(returned_item["product_id"], refund_date, "Return", 1, order_id, "Customer return")
                        cash_transactions.append({"cash_transaction_id": f"CT{len(cash_transactions) + 1:08d}", "transaction_date": current.isoformat(), "type": "customer_refund", "amount": -refund_amount, "reference_id": order_id})
            order_number += 1
        current += timedelta(days=1)

    # Monthly operating costs make cashflow analysis more realistic.
    month = start
    while month < end:
        expense = round(rng.uniform(800, 1600), 2)
        cash_transactions.append({"cash_transaction_id": f"CT{len(cash_transactions) + 1:08d}", "transaction_date": month.isoformat(), "type": "operating_expense", "amount": -expense, "reference_id": f"OPEX-{month:%Y-%m}"})
        month += timedelta(days=30)

    datasets = {
        "customers.json": customers,
        "orders.json": orders,
        "order_items.json": order_items,
        "payments.json": payments,
        "refunds.json": refunds,
        "purchase_orders.json": purchase_orders,
        "purchase_order_items.json": purchase_order_items,
        "inventory_transactions.json": inventory_transactions,
        "cash_transactions.json": cash_transactions,
        "inventory.json": [{"product_id": product_id, "on_hand": quantity} for product_id, quantity in stock.items()],
    }
    for name, rows in datasets.items():
        _write_json(target, name, rows)
    return {name.removesuffix(".json"): len(rows) for name, rows in datasets.items()}
