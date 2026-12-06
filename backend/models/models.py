"""Pydantic v2 models — request/response contracts. Mirrors live in frontend/src/lib/types.ts."""

from datetime import datetime
from typing import List, Literal, Optional

from pydantic import BaseModel, Field

from lib.dates import aware
from lib.pricing import (
    DELIVERY_METHODS,
    FINISHINGS,
    PAPER_SIZES,
    PAPER_TYPES,
    PRINT_MODES,
    PAYMENT_METHODS,
    STATUS_FLOW,
)

PaperSize = Literal["A4", "F4", "A3"]
PaperType = Literal["HVS_70", "HVS_80", "Art_Paper_150", "Bookpaper_72"]
PrintMode = Literal[
    "BW_SINGLE",
    "BW_DUPLEX",
    "COLOR_LIGHT_SINGLE",
    "COLOR_LIGHT_DUPLEX",
    "COLOR_FULL_SINGLE",
    "COLOR_FULL_DUPLEX",
]
Finishing = Literal["NONE", "LAKBAN_MIKA", "SPIRAL_KAWAT", "HARDCOVER_SKRIPSI"]
DeliveryMethod = Literal["PICKUP", "COURIER_INSTANT", "COURIER_EXPEDITION"]
PaymentMethod = Literal["ONLINE", "COD"]
OrderStatus = Literal[tuple(STATUS_FLOW)]  # type: ignore[misc]


# ---------- auth ----------
class UserOut(BaseModel):
    id: str
    name: str
    email: str
    phone: str
    role: str
    created_at: datetime


class RegisterIn(BaseModel):
    name: str = Field(min_length=2, max_length=80)
    email: str = Field(min_length=5, max_length=120)
    phone: str = Field(min_length=8, max_length=20)
    password: str = Field(min_length=6, max_length=100)


class LoginIn(BaseModel):
    email: str
    password: str


# ---------- orders ----------
class PrintSpec(BaseModel):
    paper_size: PaperSize
    paper_type: PaperType
    print_mode: PrintMode
    finishing: Finishing
    copies: int = Field(ge=1, le=100)
    pages: int = Field(ge=1, le=2000)


class OrderCreateIn(BaseModel):
    specs: PrintSpec
    delivery_method: DeliveryMethod
    address: Optional[str] = None
    payment_method: PaymentMethod
    notes: Optional[str] = None


class OrderHistoryEntry(BaseModel):
    status: str
    at: datetime


class OrderUpdateIn(BaseModel):
    status: Optional[OrderStatus] = None
    payment_status: Optional[Literal["UNPAID", "PAID"]] = None


class OrderOut(BaseModel):
    id: str
    code: str
    user_id: str
    user_name: str
    user_phone: str
    status: str
    payment_method: str
    payment_status: str
    file_name: str
    file_size: int
    file_url: str
    specs: PrintSpec
    delivery_method: str
    address: Optional[str] = None
    notes: Optional[str] = None
    subtotal: int
    finishing_price: int
    delivery_price: int
    total: int
    history: List[OrderHistoryEntry] = []
    created_at: datetime
    updated_at: datetime


def order_from_row(row: dict, history: list[dict]) -> OrderOut:
    """Baris tabel `orders` (spesifikasi disimpan per kolom) + baris `order_history` -> OrderOut."""
    return OrderOut(
        id=row["id"],
        code=row["code"],
        user_id=row["user_id"],
        user_name=row["user_name"],
        user_phone=row["user_phone"],
        status=row["status"],
        payment_method=row["payment_method"],
        payment_status=row["payment_status"],
        file_name=row["file_name"],
        file_size=row["file_size"],
        file_url=f"/api/files/{row['id']}",
        specs=PrintSpec(
            paper_size=row["paper_size"],
            paper_type=row["paper_type"],
            print_mode=row["print_mode"],
            finishing=row["finishing"],
            copies=row["copies"],
            pages=row["pages"],
        ),
        delivery_method=row["delivery_method"],
        address=row.get("address"),
        notes=row.get("notes"),
        subtotal=row["subtotal"],
        finishing_price=row["finishing_price"],
        delivery_price=row["delivery_price"],
        total=row["total"],
        history=[OrderHistoryEntry(status=h["status"], at=aware(h["at"])) for h in history],
        created_at=aware(row["created_at"]),
        updated_at=aware(row["updated_at"]),
    )


# ---------- pricing ----------
class PricingOut(BaseModel):
    paper_sizes: dict
    paper_types: dict
    print_modes: dict
    finishings: dict
    delivery_methods: dict
    payment_methods: dict
    statuses: list
    status_labels: dict
    store: dict
