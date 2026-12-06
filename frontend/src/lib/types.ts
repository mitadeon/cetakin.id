// Hand-written mirrors of the backend Pydantic models (backend/models/models.py).
// Nothing infers across the HTTP boundary — keep these in sync in the same edit.

export type PaperSize = "A4" | "F4" | "A3";
export type PaperType = "HVS_70" | "HVS_80" | "Art_Paper_150" | "Bookpaper_72";
export type PrintMode =
  | "BW_SINGLE"
  | "BW_DUPLEX"
  | "COLOR_LIGHT_SINGLE"
  | "COLOR_LIGHT_DUPLEX"
  | "COLOR_FULL_SINGLE"
  | "COLOR_FULL_DUPLEX";
export type Finishing = "NONE" | "LAKBAN_MIKA" | "SPIRAL_KAWAT" | "HARDCOVER_SKRIPSI";
export type DeliveryMethod = "PICKUP" | "COURIER_INSTANT" | "COURIER_EXPEDITION";
export type PaymentMethod = "ONLINE" | "COD";
export type OrderStatus =
  | "MENUNGGU_PEMBAYARAN"
  | "ANTREAN_CETAK"
  | "SEDANG_DICETAK"
  | "FINISHING"
  | "SIAP_DIAMBIL"
  | "SEDANG_DIANTAR"
  | "SELESAI";
export type PaymentStatus = "UNPAID" | "PAID";

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: "user" | "admin";
  created_at: string;
}

export interface PrintSpec {
  paper_size: PaperSize;
  paper_type: PaperType;
  print_mode: PrintMode;
  finishing: Finishing;
  copies: number;
  pages: number;
}

export interface OrderHistoryEntry {
  status: string;
  at: string;
}

export interface Order {
  id: string;
  code: string;
  user_id: string;
  user_name: string;
  user_phone: string;
  status: OrderStatus;
  payment_method: PaymentMethod;
  payment_status: PaymentStatus;
  file_name: string;
  file_size: number;
  file_url: string;
  specs: PrintSpec;
  delivery_method: DeliveryMethod;
  address: string | null;
  notes: string | null;
  subtotal: number;
  finishing_price: number;
  delivery_price: number;
  total: number;
  history: OrderHistoryEntry[];
  created_at: string;
  updated_at: string;
}

export interface Pricing {
  paper_sizes: Record<string, number>;
  paper_types: Record<string, number>;
  print_modes: Record<string, number>;
  finishings: Record<string, { price: number; name: string; eta_hours: number }>;
  delivery_methods: Record<string, { price: number; name: string }>;
  payment_methods: Record<string, string>;
  statuses: string[];
  status_labels: Record<string, string>;
  store: { name: string; whatsapp: string; address: string; hours: string };
}

export interface AdminStats {
  total_orders: number;
  online_revenue: number;
  cod_pending: number;
  active_orders: number;
  unpaid_online: number;
}
