// Indonesian formatting + shared label/color maps for statuses.
import { ApiError } from "./api";
import type { OrderStatus } from "./types";

export function formatRp(n: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(n);
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export const STATUS_LABELS: Record<OrderStatus, string> = {
  MENUNGGU_PEMBAYARAN: "Menunggu Pembayaran",
  ANTREAN_CETAK: "Antrean Cetak",
  SEDANG_DICETAK: "Sedang Dicetak",
  FINISHING: "Finishing / Jilid",
  SIAP_DIAMBIL: "Siap Diambil",
  SEDANG_DIANTAR: "Sedang Diantar",
  SELESAI: "Selesai",
};

export const STATUS_BADGE_CLASS: Record<OrderStatus, string> = {
  MENUNGGU_PEMBAYARAN: "bg-[#78350F] text-[#FDE68A] border-[#B45309]/40",
  ANTREAN_CETAK: "bg-[#0C4A6E] text-[#7DD3FC] border-[#0369A1]/40",
  SEDANG_DICETAK: "bg-[#0C4A6E] text-[#7DD3FC] border-[#0369A1]/40",
  FINISHING: "bg-[#0C4A6E] text-[#7DD3FC] border-[#0369A1]/40",
  SIAP_DIAMBIL: "bg-[#064E3B] text-[#6EE7B7] border-[#059669]/40",
  SEDANG_DIANTAR: "bg-[#064E3B] text-[#6EE7B7] border-[#059669]/40",
  SELESAI: "bg-[#1E2C44] text-[#94A3B8] border-[#223147]",
};

export function waLink(phone: string, text: string): string {
  return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
}

// FastAPI error bodies: {"detail": "string"} or {"detail": [{msg, ...}, ...]}
export function apiErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    const body = error.body as { detail?: unknown } | null;
    if (typeof body?.detail === "string") return body.detail;
    if (Array.isArray(body?.detail)) {
      return (body.detail as { msg?: string }[])
        .map((d) => d?.msg ?? "Data tidak valid")
        .join(", ");
    }
    if (error.status === 401) return "Email atau password salah";
    if (error.status === 409) return "Email sudah terdaftar, silakan login";
  }
  return "Terjadi kesalahan, coba lagi";
}
