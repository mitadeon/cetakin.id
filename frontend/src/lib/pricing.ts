// Client-side mirror of the backend pricing matrix (backend/lib/pricing.py).
// Kept local so the landing calculator works even in the static preview with no backend.
import type {
  DeliveryMethod,
  Finishing,
  OrderStatus,
  PaperSize,
  PaperType,
  PrintMode,
  PaymentMethod,
} from "./types";

export interface SpecDraft {
  paper_size: PaperSize;
  paper_type: PaperType;
  print_mode: PrintMode;
  finishing: Finishing;
  copies: number;
  pages: number;
}

export const PAPER_SIZES: Record<PaperSize, number> = { A4: 0, F4: 200, A3: 1500 };
export const PAPER_TYPES: Record<PaperType, number> = {
  HVS_70: 0,
  HVS_80: 150,
  Art_Paper_150: 1200,
  Bookpaper_72: 250,
};
export const PRINT_MODES: Record<PrintMode, number> = {
  BW_SINGLE: 300,
  BW_DUPLEX: 500,
  COLOR_LIGHT_SINGLE: 800,
  COLOR_LIGHT_DUPLEX: 1400,
  COLOR_FULL_SINGLE: 1500,
  COLOR_FULL_DUPLEX: 2600,
};
export const FINISHINGS: Record<Finishing, { price: number; name: string; eta_hours: number }> = {
  NONE: { price: 0, name: "Tanpa Jilid (Staples Saja)", eta_hours: 0.5 },
  LAKBAN_MIKA: { price: 4000, name: "Jilid Softcover / Lakban Mika", eta_hours: 1 },
  SPIRAL_KAWAT: { price: 12000, name: "Jilid Spiral Kawat + Mika Bening", eta_hours: 2 },
  HARDCOVER_SKRIPSI: {
    price: 35000,
    name: "Jilid Hardcover Skripsi (Tinta Emas / Emboss)",
    eta_hours: 12,
  },
};
export const DELIVERY_METHODS: Record<DeliveryMethod, { price: number; name: string }> = {
  PICKUP: { price: 0, name: "Ambil Sendiri di Gerai (Gratis Ongkir)" },
  COURIER_INSTANT: { price: 10000, name: "Kirim ke Kost / Kampus (Radius 5 km)" },
  COURIER_EXPEDITION: { price: 18000, name: "Ekspedisi Reguler (Luar Kampus)" },
};
export const PAYMENT_METHODS: Record<PaymentMethod, string> = {
  ONLINE: "Bayar Online (QRIS / Transfer — Midtrans)",
  COD: "COD — Bayar di Tempat",
};

export const STATUS_FLOW: OrderStatus[] = [
  "MENUNGGU_PEMBAYARAN",
  "ANTREAN_CETAK",
  "SEDANG_DICETAK",
  "FINISHING",
  "SIAP_DIAMBIL",
  "SEDANG_DIANTAR",
  "SELESAI",
];

export const STORE = {
  name: "Cetakin",
  whatsapp: "6281234567890",
  address: "Jl. Kampus Raya No. 12, Depok",
  hours: "Senin–Sabtu, 08.00–21.00 WIB",
};

export const PAPER_SIZE_LABELS: Record<PaperSize, string> = {
  A4: "A4",
  F4: "F4 / Folio",
  A3: "A3",
};
export const PAPER_TYPE_LABELS: Record<PaperType, string> = {
  HVS_70: "HVS 70 gsm",
  HVS_80: "HVS 80 gsm",
  Art_Paper_150: "Art Paper 150 gsm",
  Bookpaper_72: "Bookpaper 72 gsm",
};
export const PRINT_MODE_LABELS: Record<PrintMode, string> = {
  BW_SINGLE: "Hitam-Putih • 1 Sisi",
  BW_DUPLEX: "Hitam-Putih • Bolak-Balik",
  COLOR_LIGHT_SINGLE: "Warna Hemat • 1 Sisi",
  COLOR_LIGHT_DUPLEX: "Warna Hemat • Bolak-Balik",
  COLOR_FULL_SINGLE: "Warna Penuh • 1 Sisi",
  COLOR_FULL_DUPLEX: "Warna Penuh • Bolak-Balik",
};
export const PRINT_MODE_SHORT: Record<PrintMode, string> = {
  BW_SINGLE: "B&W",
  BW_DUPLEX: "B&B",
  COLOR_LIGHT_SINGLE: "Warna Hemat",
  COLOR_LIGHT_DUPLEX: "Warna Hemat 2s",
  COLOR_FULL_SINGLE: "Warna Penuh",
  COLOR_FULL_DUPLEX: "Warna Penuh 2s",
};
export const FINISHING_LABELS: Record<Finishing, string> = {
  NONE: "Tanpa Jilid",
  LAKBAN_MIKA: "Lakban Mika",
  SPIRAL_KAWAT: "Spiral Kawat",
  HARDCOVER_SKRIPSI: "Hardcover Skripsi",
};
export const DELIVERY_LABELS: Record<DeliveryMethod, string> = {
  PICKUP: "Ambil Sendiri",
  COURIER_INSTANT: "Kurir Kampus",
  COURIER_EXPEDITION: "Ekspedisi",
};
export const PAYMENT_LABELS: Record<PaymentMethod, string> = {
  ONLINE: "Bayar Online",
  COD: "COD",
};

export interface PriceBreakdown {
  per_page: number;
  subtotal: number;
  finishing_price: number;
  delivery_price: number;
  total: number;
}

export function calcPrice(specs: SpecDraft, delivery: DeliveryMethod): PriceBreakdown {
  const per_page = PAPER_SIZES[specs.paper_size] + PAPER_TYPES[specs.paper_type] + PRINT_MODES[specs.print_mode];
  const subtotal = per_page * specs.pages * specs.copies;
  const finishing_price = FINISHINGS[specs.finishing].price;
  const delivery_price = DELIVERY_METHODS[delivery].price;
  return {
    per_page,
    subtotal,
    finishing_price,
    delivery_price,
    total: subtotal + finishing_price + delivery_price,
  };
}
