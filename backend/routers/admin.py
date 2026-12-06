"""Rute admin: semua pesanan, statistik, ubah status/pembayaran."""

from datetime import datetime, timezone
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query

from lib.auth import require_admin
from lib.db import execute, fetch_one
from lib.orders_repo import get_order_out, get_order_row, list_orders_out
from lib.pricing import STATUS_FLOW
from models.models import OrderOut, OrderUpdateIn

router = APIRouter(prefix="/admin", tags=["admin"])


@router.get("/orders", response_model=list[OrderOut])
async def list_orders(
    status: Optional[str] = Query(default=None),
    admin: dict = Depends(require_admin),
):
    if status:
        return await list_orders_out("WHERE status = %s", (status,))
    return await list_orders_out()


@router.get("/stats")
async def get_stats(admin: dict = Depends(require_admin)):
    row = await fetch_one(
        """
        SELECT
            COUNT(*) AS total_orders,
            COALESCE(SUM(CASE WHEN payment_method = 'ONLINE' AND payment_status = 'PAID' THEN total END), 0) AS online_revenue,
            COALESCE(SUM(CASE WHEN payment_method = 'COD' AND payment_status <> 'PAID' THEN total END), 0) AS cod_pending,
            COALESCE(SUM(CASE WHEN status <> 'SELESAI' THEN 1 ELSE 0 END), 0) AS active_orders,
            COALESCE(SUM(CASE WHEN payment_method = 'ONLINE' AND payment_status = 'UNPAID' THEN 1 ELSE 0 END), 0) AS unpaid_online
        FROM orders
        """
    )
    row = row or {}
    return {key: int(row.get(key) or 0) for key in (
        "total_orders", "online_revenue", "cod_pending", "active_orders", "unpaid_online"
    )}


@router.patch("/orders/{order_id}", response_model=OrderOut)
async def update_order(
    order_id: str,
    input: OrderUpdateIn,
    admin: dict = Depends(require_admin),
):
    order = await get_order_row(order_id)
    if not order:
        raise HTTPException(status_code=404, detail="Pesanan tidak ditemukan")

    updates: dict = {}
    now = datetime.now(timezone.utc).replace(tzinfo=None)
    status_changed = False

    if input.status and input.status != order["status"]:
        if input.status not in STATUS_FLOW:
            raise HTTPException(status_code=400, detail="Status tidak valid")
        updates["status"] = input.status
        status_changed = True
    if input.payment_status and input.payment_status != order["payment_status"]:
        updates["payment_status"] = input.payment_status
    if input.status in ("SELESAI", "SIAP_DIAMBIL", "SEDANG_DIANTAR"):
        # pesanan online yang sudah siap/selesai otomatis dianggap lunas; COD tetap ditagih manual
        if order["payment_method"] == "ONLINE" and order["payment_status"] == "UNPAID":
            updates["payment_status"] = "PAID"

    if updates:
        updates["updated_at"] = now
        set_clause = ", ".join(f"{column} = %s" for column in updates)
        await execute(
            f"UPDATE orders SET {set_clause} WHERE id = %s",
            (*updates.values(), order_id),
        )
        if status_changed:
            await execute(
                "INSERT INTO order_history (order_id, status, at) VALUES (%s, %s, %s)",
                (order_id, updates["status"], now),
            )

    return await get_order_out(order_id)
