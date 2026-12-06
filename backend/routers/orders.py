
"""Rute pesanan pelanggan dan integrasi pembayaran Midtrans Snap."""

import json
import os
import random
import string
import uuid
from datetime import datetime, timezone
from decimal import Decimal, InvalidOperation
from pathlib import Path

import midtransclient
from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from fastapi.responses import FileResponse
from starlette.concurrency import run_in_threadpool

from lib.auth import get_current_user
from lib.db import execute, fetch_one
from lib.orders_repo import get_order_out, get_order_row, list_orders_out
from lib.pricing import (
    DELIVERY_METHODS,
    FINISHINGS,
    PAPER_SIZES,
    PAPER_TYPES,
    PAYMENT_METHODS,
    PRINT_MODES,
    STATUS_FLOW,
    STATUS_LABELS,
    STORE,
    calc_price,
)
from models.models import OrderCreateIn, OrderOut, PricingOut

router = APIRouter(tags=["orders"])

UPLOAD_DIR = Path(__file__).resolve().parent.parent / "uploads"
UPLOAD_DIR.mkdir(exist_ok=True)

MAX_BYTES = 20 * 1024 * 1024
ALLOWED_EXTENSIONS = {".pdf", ".doc", ".docx"}


def now_utc() -> datetime:
    return datetime.now(timezone.utc).replace(tzinfo=None)


def get_midtrans_client():
    server_key = os.getenv("MIDTRANS_SERVER_KEY")
    client_key = os.getenv("MIDTRANS_CLIENT_KEY")
    is_production = (
        os.getenv("MIDTRANS_IS_PRODUCTION", "false").lower() == "true"
    )

    if not server_key:
        raise HTTPException(
            status_code=500,
            detail="MIDTRANS_SERVER_KEY belum dikonfigurasi",
        )

    return midtransclient.CoreApi(
        is_production=is_production,
        server_key=server_key,
        client_key=client_key or "",
    )


def get_midtrans_snap():
    server_key = os.getenv("MIDTRANS_SERVER_KEY")
    client_key = os.getenv("MIDTRANS_CLIENT_KEY")
    is_production = (
        os.getenv("MIDTRANS_IS_PRODUCTION", "false").lower() == "true"
    )

    if not server_key:
        raise HTTPException(
            status_code=500,
            detail="MIDTRANS_SERVER_KEY belum dikonfigurasi",
        )

    return midtransclient.Snap(
        is_production=is_production,
        server_key=server_key,
        client_key=client_key or "",
    )


@router.get("/pricing", response_model=PricingOut)
async def get_pricing():
    return PricingOut(
        paper_sizes=PAPER_SIZES,
        paper_types=PAPER_TYPES,
        print_modes=PRINT_MODES,
        finishings=FINISHINGS,
        delivery_methods=DELIVERY_METHODS,
        payment_methods=PAYMENT_METHODS,
        statuses=STATUS_FLOW,
        status_labels=STATUS_LABELS,
        store=STORE,
    )


async def new_code() -> str:
    while True:
        code = "CTK-" + "".join(
            random.choices(string.ascii_uppercase + string.digits, k=4)
        )
        if not await fetch_one(
            "SELECT id FROM orders WHERE code = %s",
            (code,),
        ):
            return code


# =========================================================
# MEMBUAT PESANAN
# =========================================================

@router.post("/orders", response_model=OrderOut)
async def create_order(
    payload: str = Form(...),
    file: UploadFile = File(...),
    user: dict = Depends(get_current_user),
):
    try:
        data = OrderCreateIn(**json.loads(payload))
    except Exception:
        raise HTTPException(
            status_code=422,
            detail="Data pesanan tidak valid",
        )

    filename = file.filename or "berkas"
    ext = Path(filename).suffix.lower()

    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail="Format file harus PDF atau DOC/DOCX",
        )

    content = await file.read()

    if not content:
        raise HTTPException(
            status_code=400,
            detail="File kosong",
        )

    if len(content) > MAX_BYTES:
        raise HTTPException(
            status_code=400,
            detail="Ukuran file maksimal 20 MB",
        )

    if (
        data.delivery_method in ("COURIER_INSTANT", "COURIER_EXPEDITION")
        and not (data.address or "").strip()
    ):
        raise HTTPException(
            status_code=400,
            detail="Alamat pengiriman wajib diisi",
        )

    order_id = str(uuid.uuid4())
    stored_name = f"{order_id}{ext}"
    (UPLOAD_DIR / stored_name).write_bytes(content)

    specs = data.specs.model_dump()
    price = calc_price(specs, data.delivery_method)

    now = now_utc()
    status = (
        "MENUNGGU_PEMBAYARAN"
        if data.payment_method == "ONLINE"
        else "ANTREAN_CETAK"
    )

    await execute(
        """
        INSERT INTO orders (
            id, code, user_id, user_name, user_phone, status,
            payment_method, payment_status,
            file_name, file_stored, file_size,
            paper_size, paper_type, print_mode, finishing,
            copies, pages, delivery_method, address, notes,
            subtotal, finishing_price, delivery_price, total,
            created_at, updated_at
        ) VALUES (
            %s, %s, %s, %s, %s, %s, %s, 'UNPAID',
            %s, %s, %s, %s, %s, %s, %s, %s, %s,
            %s, %s, %s, %s, %s, %s, %s, %s, %s
        )
        """,
        (
            order_id,
            await new_code(),
            user["id"],
            user["name"],
            user["phone"],
            status,
            data.payment_method,
            filename,
            stored_name,
            len(content),
            specs["paper_size"],
            specs["paper_type"],
            specs["print_mode"],
            specs["finishing"],
            specs["copies"],
            specs["pages"],
            data.delivery_method,
            (data.address or "").strip() or None,
            (data.notes or "").strip() or None,
            price["subtotal"],
            price["finishing_price"],
            price["delivery_price"],
            price["total"],
            now,
            now,
        ),
    )

    await execute(
        """
        INSERT INTO order_history (order_id, status, at)
        VALUES (%s, %s, %s)
        """,
        (order_id, status, now),
    )

    return await get_order_out(order_id)


# =========================================================
# DAFTAR DAN DETAIL PESANAN
# =========================================================

@router.get("/orders", response_model=list[OrderOut])
async def list_orders(user: dict = Depends(get_current_user)):
    return await list_orders_out(
        "WHERE user_id = %s",
        (user["id"],),
    )


@router.get("/orders/{order_id}", response_model=OrderOut)
async def get_order(
    order_id: str,
    user: dict = Depends(get_current_user),
):
    order = await get_order_row(order_id)

    if not order:
        raise HTTPException(
            status_code=404,
            detail="Pesanan tidak ditemukan",
        )

    if order["user_id"] != user["id"] and user.get("role") != "admin":
        raise HTTPException(
            status_code=403,
            detail="Tidak punya akses ke pesanan ini",
        )

    return await get_order_out(order_id)


# =========================================================
# MEMBUAT TRANSAKSI MIDTRANS SNAP
# =========================================================

@router.post("/orders/{order_id}/pay")
async def pay_order(
    order_id: str,
    user: dict = Depends(get_current_user),
):
    order = await get_order_row(order_id)

    if not order:
        raise HTTPException(
            status_code=404,
            detail="Pesanan tidak ditemukan",
        )

    if order["user_id"] != user["id"]:
        raise HTTPException(
            status_code=403,
            detail="Tidak punya akses ke pesanan ini",
        )

    if order["payment_method"] != "ONLINE":
        raise HTTPException(
            status_code=400,
            detail="Pesanan ini menggunakan metode COD",
        )

    if order["payment_status"] == "PAID":
        raise HTTPException(
            status_code=400,
            detail="Pesanan ini sudah dibayar",
        )

    if order["status"] != "MENUNGGU_PEMBAYARAN":
        raise HTTPException(
            status_code=400,
            detail="Pesanan tidak dapat dibayar",
        )

    # Jika transaksi terakhir masih memiliki token, gunakan token itu.
    existing = await fetch_one(
        """
        SELECT provider_order_id, snap_token, transaction_status
        FROM payment_transactions
        WHERE order_id = %s
        ORDER BY created_at DESC
        LIMIT 1
        """,
        (order_id,),
    )

    if existing and existing["snap_token"]:
        if existing["transaction_status"] in ("PENDING", "CHALLENGE"):
            return {
                "order_id": order_id,
                "provider_order_id": existing["provider_order_id"],
                "snap_token": existing["snap_token"],
                "message": "Gunakan transaksi pembayaran yang masih tersedia",
            }

    provider_order_id = f"CTK-{uuid.uuid4().hex}"

    parameter = {
        "transaction_details": {
            "order_id": provider_order_id,
            "gross_amount": int(order["total"]),
        },
        "customer_details": {
            "first_name": order["user_name"],
            "phone": order["user_phone"],
        },
        "item_details": [
            {
                "id": order["code"],
                "price": int(order["total"]),
                "quantity": 1,
                "name": f"Pesanan Cetakin {order['code']}",
            }
        ],
    }

    try:
        snap = get_midtrans_snap()
        transaction = await run_in_threadpool(
            snap.create_transaction,
            parameter,
        )

        snap_token = transaction["token"]
        redirect_url = transaction["redirect_url"]

    except HTTPException:
        raise
    except Exception as error:
        print("Midtrans create transaction error:", str(error))
        raise HTTPException(
            status_code=502,
            detail="Gagal membuat transaksi pembayaran Midtrans",
        )

    now = now_utc()

    await execute(
        """
        INSERT INTO payment_transactions (
            id, order_id, provider_order_id, snap_token,
            gross_amount, transaction_status,
            created_at, updated_at
        ) VALUES (%s, %s, %s, %s, %s, 'PENDING', %s, %s)
        """,
        (
            str(uuid.uuid4()),
            order_id,
            provider_order_id,
            snap_token,
            int(order["total"]),
            now,
            now,
        ),
    )

    return {
        "order_id": order_id,
        "provider_order_id": provider_order_id,
        "snap_token": snap_token,
        "redirect_url": redirect_url,
        "message": "Transaksi pembayaran berhasil dibuat",
    }


# =========================================================
# NOTIFIKASI PEMBAYARAN MIDTRANS
# =========================================================

@router.post("/payments/midtrans/notification")
async def midtrans_notification(payload: dict):
    """
    Endpoint publik yang dipanggil oleh Midtrans.
    Jangan memasang get_current_user di endpoint ini.
    SDK akan mengambil status transaksi langsung dari Midtrans.
    """

    try:
        core = get_midtrans_client()

        status_response = await run_in_threadpool(
            core.transactions.notification,
            payload,
        )

    except Exception as error:
        print("Midtrans notification verification error:", str(error))
        raise HTTPException(
            status_code=400,
            detail="Notifikasi pembayaran tidak dapat diverifikasi",
        )

    provider_order_id = status_response.get("order_id")

    if not provider_order_id:
        raise HTTPException(
            status_code=400,
            detail="Order ID dari Midtrans tidak ditemukan",
        )

    payment = await fetch_one(
        """
        SELECT *
        FROM payment_transactions
        WHERE provider_order_id = %s
        LIMIT 1
        """,
        (provider_order_id,),
    )

    if not payment:
        raise HTTPException(
            status_code=404,
            detail="Transaksi pembayaran tidak ditemukan",
        )

    # Pastikan jumlah pembayaran sesuai dengan data transaksi lokal.
    try:
        midtrans_amount = Decimal(
            str(status_response.get("gross_amount", "0"))
        )
        local_amount = Decimal(str(payment["gross_amount"]))

    except (InvalidOperation, TypeError):
        raise HTTPException(
            status_code=400,
            detail="Nominal pembayaran tidak valid",
        )

    if midtrans_amount != local_amount:
        raise HTTPException(
            status_code=400,
            detail="Nominal pembayaran tidak sesuai",
        )

    transaction_status = str(
        status_response.get("transaction_status", "")
    ).lower()

    fraud_status = str(
        status_response.get("fraud_status", "")
    ).lower()

    status_code = str(status_response.get("status_code", ""))

    transaction_id = status_response.get("transaction_id")
    payment_type = status_response.get("payment_type")

    now = now_utc()

    await execute(
        """
        UPDATE payment_transactions
        SET transaction_id = %s,
            transaction_status = %s,
            fraud_status = %s,
            payment_type = %s,
            updated_at = %s
        WHERE provider_order_id = %s
        """,
        (
            transaction_id,
            transaction_status.upper(),
            fraud_status.upper() or None,
            payment_type,
            now,
            provider_order_id,
        ),
    )

    # Hanya transaksi yang telah dikonfirmasi Midtrans
    # dengan status berhasil yang boleh mengubah pesanan menjadi PAID.
    payment_success = (
        status_code == "200"
        and transaction_status in ("settlement", "capture")
        and fraud_status == "accept"
    )

    if payment_success:
        order = await get_order_row(payment["order_id"])

        if not order:
            raise HTTPException(
                status_code=404,
                detail="Pesanan terkait transaksi tidak ditemukan",
            )

        if order["payment_status"] != "PAID":
            await execute(
                """
                UPDATE orders
                SET payment_status = 'PAID',
                    status = 'ANTREAN_CETAK',
                    updated_at = %s
                WHERE id = %s
                  AND payment_status <> 'PAID'
                """,
                (now, payment["order_id"]),
            )

            # Tambahkan riwayat hanya jika pesanan baru berubah menjadi PAID.
            updated_order = await get_order_row(payment["order_id"])

            if updated_order and updated_order["payment_status"] == "PAID":
                history_exists = await fetch_one(
                    """
                    SELECT id
                    FROM order_history
                    WHERE order_id = %s
                      AND status = 'ANTREAN_CETAK'
                    LIMIT 1
                    """,
                    (payment["order_id"],),
                )

                if not history_exists:
                    await execute(
                        """
                        INSERT INTO order_history (order_id, status, at)
                        VALUES (%s, 'ANTREAN_CETAK', %s)
                        """,
                        (payment["order_id"], now),
                    )

    return {
        "success": True,
        "order_id": payment["order_id"],
        "transaction_status": transaction_status,
        "payment_success": payment_success,
        "message": "Notifikasi pembayaran berhasil diproses",
    }


# =========================================================
# UNDUH BERKAS PESANAN
# =========================================================

@router.get("/files/{order_id}")
async def get_file(
    order_id: str,
    user: dict = Depends(get_current_user),
):
    order = await get_order_row(order_id)

    if not order:
        raise HTTPException(
            status_code=404,
            detail="Pesanan tidak ditemukan",
        )

    if order["user_id"] != user["id"] and user.get("role") != "admin":
        raise HTTPException(
            status_code=403,
            detail="Tidak punya akses ke file ini",
        )

    path = UPLOAD_DIR / order["file_stored"]

    if not path.exists():
        raise HTTPException(
            status_code=404,
            detail="File tidak ditemukan",
        )

    return FileResponse(
        path,
        filename=order["file_name"],
    )
