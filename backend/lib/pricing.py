"""Server-side pricing matrix — the single source of truth for order pricing (IDR)."""

STORE = {
    "name": "Cetakin",
    "whatsapp": "6281234567890",
    "address": "Jl. Kampus Raya No. 12, Depok",
    "hours": "Senin–Sabtu, 08.00–21.00 WIB",
}

PAPER_SIZES = {"A4": 0, "F4": 200, "A3": 1500}

PAPER_TYPES = {"HVS_70": 0, "HVS_80": 150, "Art_Paper_150": 1200, "Bookpaper_72": 250}

PRINT_MODES = {
    "BW_SINGLE": 300,
    "BW_DUPLEX": 500,
    "COLOR_LIGHT_SINGLE": 800,
    "COLOR_LIGHT_DUPLEX": 1400,
    "COLOR_FULL_SINGLE": 1500,
    "COLOR_FULL_DUPLEX": 2600,
}

FINISHINGS = {
    "NONE": {"price": 0, "name": "Tanpa Jilid (Staples Saja)", "eta_hours": 0.5},
    "LAKBAN_MIKA": {"price": 4000, "name": "Jilid Softcover / Lakban Mika", "eta_hours": 1},
    "SPIRAL_KAWAT": {"price": 12000, "name": "Jilid Spiral Kawat + Mika Bening", "eta_hours": 2},
    "HARDCOVER_SKRIPSI": {"price": 35000, "name": "Jilid Hardcover Skripsi (Tinta Emas / Emboss)", "eta_hours": 12},
}

DELIVERY_METHODS = {
    "PICKUP": {"price": 0, "name": "Ambil Sendiri di Gerai (Gratis Ongkir)"},
    "COURIER_INSTANT": {"price": 10000, "name": "Kirim ke Kost / Kampus (Radius 5 km)"},
    "COURIER_EXPEDITION": {"price": 18000, "name": "Ekspedisi Reguler (Luar Kampus)"},
}

PAYMENT_METHODS = {"ONLINE": "Bayar Online (QRIS / Transfer — Midtrans)", "COD": "COD — Bayar di Tempat"}

STATUS_FLOW = [
    "MENUNGGU_PEMBAYARAN",
    "ANTREAN_CETAK",
    "SEDANG_DICETAK",
    "FINISHING",
    "SIAP_DIAMBIL",
    "SEDANG_DIANTAR",
    "SELESAI",
]

STATUS_LABELS = {
    "MENUNGGU_PEMBAYARAN": "Menunggu Pembayaran",
    "ANTREAN_CETAK": "Antrean Cetak",
    "SEDANG_DICETAK": "Sedang Dicetak",
    "FINISHING": "Finishing / Jilid",
    "SIAP_DIAMBIL": "Siap Diambil",
    "SEDANG_DIANTAR": "Sedang Diantar",
    "SELESAI": "Selesai",
}


def calc_price(specs: dict, delivery_method: str) -> dict:
    """Price breakdown for one order. Per-page component x pages x copies + finishing + delivery."""
    per_page = (
        PAPER_SIZES[specs["paper_size"]]
        + PAPER_TYPES[specs["paper_type"]]
        + PRINT_MODES[specs["print_mode"]]
    )
    subtotal = per_page * specs["pages"] * specs["copies"]
    finishing_price = FINISHINGS[specs["finishing"]]["price"]
    delivery_price = DELIVERY_METHODS[delivery_method]["price"]
    return {
        "subtotal": subtotal,
        "finishing_price": finishing_price,
        "delivery_price": delivery_price,
        "total": subtotal + finishing_price + delivery_price,
    }
