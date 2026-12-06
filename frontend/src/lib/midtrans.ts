
const API_URL = "http://localhost:8001/api";

declare global {
  interface Window {
    snap: {
      pay: (
        token: string,
        callbacks?: {
          onSuccess?: (result: unknown) => void;
          onPending?: (result: unknown) => void;
          onError?: (result: unknown) => void;
          onClose?: () => void;
        }
      ) => void;
    };
  }
}

export async function payWithMidtrans(
  orderId: string,
  authToken: string
) {
  const response = await fetch(
    `${API_URL}/orders/${orderId}/pay`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${authToken}`,
        "Content-Type": "application/json",
      },
    }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.detail || "Gagal membuat pembayaran");
  }

  if (!window.snap) {
    throw new Error("Snap.js belum berhasil dimuat");
  }

  window.snap.pay(data.snap_token, {
    onSuccess: () => {
      alert("Pembayaran berhasil diproses. Status pesanan akan diperbarui.");
    },
    onPending: () => {
      alert("Pembayaran masih menunggu konfirmasi.");
    },
    onError: () => {
      alert("Pembayaran mengalami kendala.");
    },
    onClose: () => {
      console.log("Halaman pembayaran ditutup.");
    },
  });

  return data;
}
