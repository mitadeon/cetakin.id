"""Query pesanan bersama untuk router pelanggan & admin (baris MySQL -> OrderOut)."""

from typing import Any, Optional, Sequence

from lib.db import fetch_all, fetch_one
from models.models import OrderOut, order_from_row


async def _history_for(order_ids: list[str]) -> dict[str, list[dict]]:
    if not order_ids:
        return {}
    placeholders = ",".join(["%s"] * len(order_ids))
    rows = await fetch_all(
        f"SELECT order_id, status, at FROM order_history WHERE order_id IN ({placeholders}) ORDER BY at, id",
        order_ids,
    )
    grouped: dict[str, list[dict]] = {}
    for row in rows:
        grouped.setdefault(row["order_id"], []).append(row)
    return grouped


async def get_order_row(order_id: str) -> Optional[dict]:
    return await fetch_one("SELECT * FROM orders WHERE id = %s", (order_id,))


async def get_order_out(order_id: str) -> Optional[OrderOut]:
    row = await get_order_row(order_id)
    if not row:
        return None
    history = await _history_for([row["id"]])
    return order_from_row(row, history.get(row["id"], []))


async def list_orders_out(where: str = "", args: Optional[Sequence[Any]] = None) -> list[OrderOut]:
    rows = await fetch_all(f"SELECT * FROM orders {where} ORDER BY created_at DESC LIMIT 1000", args)
    history = await _history_for([r["id"] for r in rows])
    return [order_from_row(r, history.get(r["id"], [])) for r in rows]
