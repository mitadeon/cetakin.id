
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { motion } from "motion/react";
import { toast } from "sonner";
import {
  ArrowLeft,
  ArrowRight,
  FileText,
  Loader2,
  Lock,
  UploadCloud,
  Wallet,
} from "lucide-react";

import { apiUpload } from "@/lib/api";
import { apiErrorMessage, formatBytes, formatRp } from "@/lib/format";
import {
  calcPrice,
  DELIVERY_LABELS,
  DELIVERY_METHODS,
  FINISHINGS,
  FINISHING_LABELS,
  PAPER_SIZE_LABELS,
  PAPER_SIZES,
  PAPER_TYPE_LABELS,
  PAPER_TYPES,
  PAYMENT_LABELS,
  PRINT_MODES,
  PRINT_MODE_LABELS,
} from "@/lib/pricing";
import type {
  DeliveryMethod,
  Finishing,
  Order,
  PaperSize,
  PaperType,
  PaymentMethod,
  PrintMode,
} from "@/lib/types";
import { useMe } from "@/lib/useMe";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

const STEPS = [
  "Unggah Berkas",
  "Spesifikasi Cetak",
  "Kirim & Bayar",
  "Konfirmasi",
];

interface ChipOption<T extends string> {
  value: T;
  label: string;
  extra?: string;
}

type OrderPayload = {
  specs: {
    paper_size: PaperSize;
    paper_type: PaperType;
    print_mode: PrintMode;
    finishing: Finishing;
    copies: number;
    pages: number;
  };
  delivery_method: DeliveryMethod;
  address: string | null;
  payment_method: PaymentMethod;
  notes: string | null;
};

function ChipGroup<T extends string>(props: {
  value: T;
  onChange: (value: T) => void;
  options: ChipOption<T>[];
  testPrefix: string;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {props.options.map((option) => (
        <button
          key={option.value}
          type="button"
          data-testid={`${props.testPrefix}-${option.value}`}
          onClick={() => props.onChange(option.value)}
          className={cn(
            "rounded-lg border px-3 py-1.5 text-sm transition-all hover:scale-[1.02]",
            props.value === option.value
              ? "border-primary bg-primary/15 text-primary shadow-[0_0_12px_rgba(2,132,199,0.25)]"
              : "border-border bg-secondary/40 text-muted-foreground hover:border-primary/40 hover:text-foreground"
          )}
        >
          {option.label}
          {option.extra ? (
            <span className="ml-1.5 text-xs opacity-75">
              {option.extra}
            </span>
          ) : null}
        </button>
      ))}
    </div>
  );
}

function LoginPrompt() {
  return (
    <div className="mx-auto max-w-md px-4 py-24">
      <Card>
        <CardContent className="space-y-4 p-8 text-center">
          <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-primary/15 text-primary">
            <Lock className="size-6" />
          </span>

          <h2 className="text-2xl font-bold">Masuk Dulu, Ya</h2>

          <p className="text-muted-foreground">
            Untuk memesan cetakan dan melacak statusnya, kamu perlu masuk
            atau membuat akun terlebih dahulu.
          </p>

          <div className="flex justify-center gap-3 pt-2">
            <Link
              to="/login?next=/order"
              className={buttonVariants({})}
              data-testid="order-login-link"
            >
              Masuk
            </Link>

            <Link
              to="/register?next=/order"
              className={buttonVariants({ variant: "outline" })}
              data-testid="order-register-link"
            >
              Daftar
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default function OrderWizard() {
  const { data: me, isLoading: meLoading } = useMe();
  const navigate = useNavigate();

  const [step, setStep] = useState(0);
  const [file, setFile] = useState<File | null>(null);
  const [pages, setPages] = useState("");
  const [copies, setCopies] = useState("1");
  const [paperSize, setPaperSize] = useState<PaperSize>("A4");
  const [paperType, setPaperType] = useState<PaperType>("HVS_70");
  const [printMode, setPrintMode] = useState<PrintMode>("BW_SINGLE");
  const [finishing, setFinishing] = useState<Finishing>("NONE");
  const [delivery, setDelivery] = useState<DeliveryMethod>("PICKUP");
  const [address, setAddress] = useState("");
  const [payment, setPayment] = useState<PaymentMethod>("ONLINE");
  const [notes, setNotes] = useState("");

  const draft = {
    paper_size: paperSize,
    paper_type: paperType,
    print_mode: printMode,
    finishing,
    copies: Math.max(1, Number(copies) || 1),
    pages: Math.max(1, Number(pages) || 1),
  };

  const breakdown = calcPrice(draft, delivery);

  const mutation = useMutation<Order, Error, void>({
    mutationFn: async (): Promise<Order> => {
      if (!file) {
        throw new Error("Berkas belum dipilih");
      }

      const payload: OrderPayload = {
        specs: draft,
        delivery_method: delivery,
        address: address.trim() || null,
        payment_method: payment,
        notes: notes.trim() || null,
      };

      const form = new FormData();
      form.append("payload", JSON.stringify(payload));
      form.append("file", file);

      return apiUpload<Order>("/orders", form);
    },

    onSuccess: (order: Order) => {
      toast.success(`Pesanan ${order.code} berhasil dibuat!`);
      navigate(`/orders/${order.id}`);
    },

    onError: (error: Error) => {
      toast.error(apiErrorMessage(error));
    },
  });

  if (meLoading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-24">
        <div className="h-8 w-56 animate-pulse rounded-lg bg-secondary" />
      </div>
    );
  }

  if (!me) return <LoginPrompt />;

  const needsCourier =
    delivery === "COURIER_INSTANT" ||
    delivery === "COURIER_EXPEDITION";

  const step0Valid = file !== null && Number(pages) >= 1;
  const step2Valid = !needsCourier || address.trim().length > 5;

  const goNext = () => {
    if (step === 0 && !step0Valid) {
      toast.error("Pilih berkas dan isi jumlah halaman dulu");
      return;
    }

    if (step === 2 && !step2Valid) {
      toast.error("Isi alamat pengiriman minimal 6 karakter");
      return;
    }

    setStep((s) => Math.min(3, s + 1));
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">
          Formulir Pesanan Cetak Mahasiswa
        </h1>

        <p className="mt-1 text-muted-foreground">
          Empat langkah cepat — berkas kamu langsung masuk antrean gerai.
        </p>
      </div>

      {/* Progress */}
      <ol
        className="mb-8 grid grid-cols-4 gap-2"
        data-testid="wizard-steps"
      >
        {STEPS.map((label, i) => (
          <li
            key={label}
            className="flex flex-col items-center gap-1.5 text-center"
          >
            <span
              className={cn(
                "flex size-9 items-center justify-center rounded-full border-2 text-sm font-semibold transition-colors",
                i < step && "border-primary bg-primary text-primary-foreground",
                i === step && "border-primary text-primary",
                i > step && "border-border text-muted-foreground"
              )}
            >
              {i + 1}
            </span>

            <span
              className={cn(
                "text-xs sm:text-sm",
                i === step
                  ? "font-semibold text-foreground"
                  : "text-muted-foreground"
              )}
            >
              {label}
            </span>
          </li>
        ))}
      </ol>

      <div className="grid items-start gap-6 lg:grid-cols-[1.4fr_0.6fr]">
        <Card>
          <CardContent className="p-6">
            <motion.div
              key={step}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25 }}
            >
              {step === 0 && (
                <div className="space-y-6">
                  <div>
                    <h2 className="text-xl font-semibold">Unggah Berkas</h2>
                    <p className="text-sm text-muted-foreground">
                      Format PDF atau DOC/DOCX, maksimal 20 MB.
                    </p>
                  </div>

                  <label
                    className={cn(
                      "flex cursor-pointer flex-col items-center gap-3 rounded-2xl border-2 border-dashed p-10 text-center transition-colors",
                      file
                        ? "border-primary/60 bg-primary/5"
                        : "border-border hover:border-primary/50 hover:bg-secondary/30"
                    )}
                    data-testid="upload-dropzone"
                  >
                    <UploadCloud className="size-10 text-primary" />

                    {file ? (
                      <>
                        <span
                          className="flex items-center gap-2 font-medium"
                          data-testid="upload-file-name"
                        >
                          <FileText className="size-4 text-primary" />
                          {file.name}
                        </span>

                        <span
                          className="text-sm text-muted-foreground"
                          data-testid="upload-file-size"
                        >
                          {formatBytes(file.size)} — klik untuk mengganti
                        </span>
                      </>
                    ) : (
                      <>
                        <span className="font-medium">
                          Tarik & lepas berkas di sini
                        </span>

                        <span className="text-sm text-muted-foreground">
                          atau klik untuk memilih
                        </span>
                      </>
                    )}

                    <input
                      type="file"
                      accept=".pdf,.doc,.docx"
                      className="hidden"
                      data-testid="upload-file-input"
                      onChange={(e) =>
                        setFile(e.target.files?.[0] ?? null)
                      }
                    />
                  </label>

                  <div className="space-y-1.5">
                    <Label htmlFor="order-pages">
                      Perkiraan Jumlah Halaman
                    </Label>

                    <Input
                      id="order-pages"
                      type="number"
                      min={1}
                      max={2000}
                      placeholder="Contoh: 50"
                      value={pages}
                      onChange={(e) => setPages(e.target.value)}
                      data-testid="order-pages-input"
                    />

                    <p className="text-xs text-muted-foreground">
                      Cek di detail dokumen (Word/PDF viewer) — ini dasar
                      perhitungan harga.
                    </p>
                  </div>
                </div>
              )}

              {step === 1 && (
                <div className="space-y-6">
                  <div>
                    <h2 className="text-xl font-semibold">
                      Spesifikasi Cetak
                    </h2>

                    <p className="text-sm text-muted-foreground">
                      Harga dihitung per halaman sesuai pilihanmu.
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    <Label>Ukuran Kertas</Label>

                    <ChipGroup
                      value={paperSize}
                      onChange={setPaperSize}
                      testPrefix="option-size"
                      options={(Object.keys(PAPER_SIZES) as PaperSize[]).map(
                        (s) => ({
                          value: s,
                          label: PAPER_SIZE_LABELS[s],
                          extra:
                            PAPER_SIZES[s] > 0
                              ? `+${formatRp(PAPER_SIZES[s])}/hl`
                              : undefined,
                        })
                      )}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label>Tipe Kertas</Label>

                    <ChipGroup
                      value={paperType}
                      onChange={setPaperType}
                      testPrefix="option-paper"
                      options={(Object.keys(PAPER_TYPES) as PaperType[]).map(
                        (t) => ({
                          value: t,
                          label: PAPER_TYPE_LABELS[t],
                          extra:
                            PAPER_TYPES[t] > 0
                              ? `+${formatRp(PAPER_TYPES[t])}/hl`
                              : undefined,
                        })
                      )}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label>Mode Cetak</Label>

                    <ChipGroup
                      value={printMode}
                      onChange={setPrintMode}
                      testPrefix="option-mode"
                      options={(Object.keys(PRINT_MODES) as PrintMode[]).map(
                        (m) => ({
                          value: m,
                          label: PRINT_MODE_LABELS[m],
                          extra: `Rp ${PRINT_MODES[m].toLocaleString("id-ID")}/hl`,
                        })
                      )}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label>Jilid / Finishing</Label>

                    <ChipGroup
                      value={finishing}
                      onChange={setFinishing}
                      testPrefix="option-finishing"
                      options={(Object.keys(FINISHINGS) as Finishing[]).map(
                        (f) => ({
                          value: f,
                          label: FINISHING_LABELS[f],
                          extra:
                            FINISHINGS[f].price > 0
                              ? `+${formatRp(FINISHINGS[f].price)}`
                              : undefined,
                        })
                      )}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="order-copies">Jumlah Salinan</Label>

                    <Input
                      id="order-copies"
                      type="number"
                      min={1}
                      max={100}
                      value={copies}
                      onChange={(e) => setCopies(e.target.value)}
                      data-testid="order-copies-input"
                    />
                  </div>
                </div>
              )}

              {step === 2 && (
                <div className="space-y-6">
                  <div>
                    <h2 className="text-xl font-semibold">
                      Metode Pengambilan & Pembayaran
                    </h2>

                    <p className="text-sm text-muted-foreground">
                      Gratis ongkir kalau ambil sendiri di gerai.
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    <Label>Pengambilan / Pengiriman</Label>

                    <ChipGroup
                      value={delivery}
                      onChange={setDelivery}
                      testPrefix="option-delivery"
                      options={(
                        Object.keys(DELIVERY_METHODS) as DeliveryMethod[]
                      ).map((d) => ({
                        value: d,
                        label: DELIVERY_METHODS[d].name,
                        extra:
                          DELIVERY_METHODS[d].price > 0
                            ? `+${formatRp(DELIVERY_METHODS[d].price)}`
                            : undefined,
                      }))}
                    />
                  </div>

                  {needsCourier && (
                    <div className="space-y-1.5">
                      <Label htmlFor="order-address">
                        Alamat Pengiriman
                      </Label>

                      <Textarea
                        id="order-address"
                        placeholder="Nama kost / gedung, jalan, no. kamar, patokan"
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        rows={3}
                        data-testid="order-address-input"
                      />
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <Label>Metode Pembayaran</Label>

                    <ChipGroup
                      value={payment}
                      onChange={setPayment}
                      testPrefix="option-payment"
                      options={(["ONLINE", "COD"] as PaymentMethod[]).map(
                        (p) => ({
                          value: p,
                          label: PAYMENT_LABELS[p],
                        })
                      )}
                    />

                    <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <Wallet className="size-3.5" />

                      {payment === "ONLINE"
                        ? "Pembayaran online berupa simulasi QRIS — coba tombol bayar setelah pesanan dibuat."
                        : "Bayar tunai saat pesanan diambil atau diantar (COD)."}
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="order-notes">Catatan (opsional)</Label>

                    <Textarea
                      id="order-notes"
                      placeholder="Contoh: skripsi pakai kertas bookpaper, cover biru"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      rows={2}
                      data-testid="order-notes-input"
                    />
                  </div>
                </div>
              )}

              {step === 3 && (
                <div className="space-y-6">
                  <div>
                    <h2 className="text-xl font-semibold">
                      Konfirmasi Pesanan
                    </h2>

                    <p className="text-sm text-muted-foreground">
                      Pastikan detail sudah benar sebelum masuk antrean cetak.
                    </p>
                  </div>

                  <dl className="space-y-2 rounded-xl border border-border bg-background/60 p-4 text-sm">
                    <div className="flex justify-between">
                      <dt className="text-muted-foreground">Berkas</dt>

                      <dd
                        className="max-w-[60%] truncate text-right"
                        data-testid="summary-file-name"
                      >
                        {file?.name}
                      </dd>
                    </div>

                    <div className="flex justify-between">
                      <dt className="text-muted-foreground">Cetak</dt>

                      <dd
                        className="text-right"
                        data-testid="summary-specs"
                      >
                        {PAPER_SIZE_LABELS[paperSize]} •{" "}
                        {PAPER_TYPE_LABELS[paperType]} •{" "}
                        {PRINT_MODE_LABELS[printMode]} • {draft.pages} hal ×{" "}
                        {draft.copies}
                      </dd>
                    </div>

                    <div className="flex justify-between">
                      <dt className="text-muted-foreground">Jilid</dt>

                      <dd
                        className="text-right"
                        data-testid="summary-finishing"
                      >
                        {FINISHINGS[finishing].name}
                      </dd>
                    </div>

                    <div className="flex justify-between">
                      <dt className="text-muted-foreground">
                        Pengambilan
                      </dt>

                      <dd
                        className="max-w-[60%] text-right"
                        data-testid="summary-delivery"
                      >
                        {DELIVERY_LABELS[delivery]}
                        {needsCourier ? ` — ${address}` : ""}
                      </dd>
                    </div>

                    <div className="flex justify-between">
                      <dt className="text-muted-foreground">Pembayaran</dt>

                      <dd
                        className="text-right"
                        data-testid="summary-payment"
                      >
                        {PAYMENT_LABELS[payment]}
                      </dd>
                    </div>
                  </dl>

                  <p className="text-xs text-muted-foreground">
                    Dengan membuat pesanan, kamu setuju bahwa jumlah halaman
                    yang ditulis adalah perkiraan dan admin akan mengonfirmasi
                    ulang via WhatsApp.
                  </p>
                </div>
              )}
            </motion.div>

            <div className="mt-8 flex justify-between">
              <Button
                variant="outline"
                onClick={() => setStep((s) => Math.max(0, s - 1))}
                disabled={step === 0}
                data-testid="prev-step-button"
              >
                <ArrowLeft className="size-4" />
                Kembali
              </Button>

              {step < 3 ? (
                <Button
                  onClick={goNext}
                  data-testid="next-step-button"
                >
                  Lanjut
                  <ArrowRight className="size-4" />
                </Button>
              ) : (
                <Button
                  onClick={() => mutation.mutate()}
                  disabled={mutation.isPending}
                  data-testid="submit-order-button"
                >
                  {mutation.isPending ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : null}
                  Buat Pesanan — {formatRp(breakdown.total)}
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Ringkasan harga */}
        <Card className="lg:sticky lg:top-24">
          <CardContent className="space-y-3 p-6">
            <h3 className="font-semibold">Ringkasan Biaya</h3>

            <div className="space-y-2 text-sm">
              <div className="flex justify-between text-muted-foreground">
                <span>
                  Cetak ({draft.pages} × {draft.copies} × Rp{" "}
                  {breakdown.per_page.toLocaleString("id-ID")})
                </span>

                <span data-testid="summary-subtotal">
                  {formatRp(breakdown.subtotal)}
                </span>
              </div>

              <div className="flex justify-between text-muted-foreground">
                <span>Jilid / Finishing</span>

                <span data-testid="summary-finishing-price">
                  {formatRp(breakdown.finishing_price)}
                </span>
              </div>

              <div className="flex justify-between text-muted-foreground">
                <span>Pengiriman</span>

                <span data-testid="summary-delivery-price">
                  {formatRp(breakdown.delivery_price)}
                </span>
              </div>

              <div className="flex justify-between border-t border-border pt-2 text-base font-semibold">
                <span>Total</span>

                <span
                  className="text-primary"
                  data-testid="summary-total"
                >
                  {formatRp(breakdown.total)}
                </span>
              </div>
            </div>

            <p className="text-xs text-muted-foreground">
              Estimasi siap: ±{FINISHINGS[finishing].eta_hours} jam setelah
              pembayaran{" "}
              {payment === "ONLINE"
                ? "dikonfirmasi"
                : "(COD: setelah antrean)"}.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}