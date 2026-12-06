import { useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "motion/react";
import {
  BookOpen,
  CheckCircle2,
  Clock,
  FileText,
  MapPin,
  MessageCircle,
  Printer,
  ShieldCheck,
  Truck,
  UploadCloud,
  Wallet,
} from "lucide-react";

import { formatRp, waLink } from "@/lib/format";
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
  PRINT_MODES,
  PRINT_MODE_LABELS,
  STORE,
} from "@/lib/pricing";
import type { DeliveryMethod, Finishing, PaperSize, PaperType, PrintMode } from "@/lib/types";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

const HERO_IMAGE =
  "https://images.unsplash.com/photo-1529119513315-c7c361862fc7?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjA1MDV8MHwxfHNlYXJjaHwyfHxzdHVkZW50JTIwcHJpbnRpbmclMjBzdHVkeSUyMGRvY3VtZW50fGVufDB8fHx8MTc5NDIyNzQzMHww&ixlib=rb-4.1.0&q=85";

const FINISHING_IMAGES: Record<string, string> = {
  HARDCOVER_SKRIPSI:
    "https://images.unsplash.com/photo-1621944190310-e3cca1564bd7?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2Nzd8MHwxfHNlYXJjaHwzfHxib29rJTIwYmluZGluZyUyMGhhcmRjb3ZlciUyMHByaW50aW5nfGVufDB8fHx8MTc5NDIyNzQzMHww&ixlib=rb-4.1.0&q=85",
  SPIRAL_KAWAT:
    "https://images.unsplash.com/photo-1573848855919-9abecc93e456?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2Nzd8MHwxfHNlYXJjaHw0fHxib29rJTIwYmluZGluZyUyMGhhcmRjb3ZlciUyMHByaW50aW5nfGVufDB8fHx8MTc5NDIyNzQzMHww&ixlib=rb-4.1.0&q=85",
};

interface ChipOption<T extends string> {
  value: T;
  label: string;
  extra?: string;
}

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
              : "border-border bg-secondary/40 text-muted-foreground hover:border-primary/40 hover:text-foreground",
          )}
        >
          {option.label}
          {option.extra ? <span className="ml-1.5 text-xs opacity-75">{option.extra}</span> : null}
        </button>
      ))}
    </div>
  );
}

function PriceCalculator() {
  const [pages, setPages] = useState("50");
  const [copies, setCopies] = useState("1");
  const [paperSize, setPaperSize] = useState<PaperSize>("A4");
  const [paperType, setPaperType] = useState<PaperType>("HVS_70");
  const [printMode, setPrintMode] = useState<PrintMode>("BW_SINGLE");
  const [finishing, setFinishing] = useState<Finishing>("NONE");
  const [delivery, setDelivery] = useState<DeliveryMethod>("PICKUP");

  const draft = {
    paper_size: paperSize,
    paper_type: paperType,
    print_mode: printMode,
    finishing,
    copies: Math.max(1, Number(copies) || 1),
    pages: Math.max(1, Number(pages) || 1),
  };
  const breakdown = calcPrice(draft, delivery);

  return (
    <Card className="border-border/80 bg-card/90 shadow-2xl backdrop-blur">
      <CardContent className="space-y-5 p-6">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold" data-testid="calc-title">
            Simulasi Harga
          </h3>
          <span className="rounded-full bg-primary/15 px-2.5 py-1 text-xs font-medium text-primary">
            Real-time
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="calc-pages">Jumlah Halaman</Label>
            <Input
              id="calc-pages"
              type="number"
              min={1}
              value={pages}
              onChange={(e) => setPages(e.target.value)}
              data-testid="calc-pages-input"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="calc-copies">Salinan</Label>
            <Input
              id="calc-copies"
              type="number"
              min={1}
              max={100}
              value={copies}
              onChange={(e) => setCopies(e.target.value)}
              data-testid="calc-copies-input"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label>Ukuran Kertas</Label>
          <ChipGroup
            value={paperSize}
            onChange={setPaperSize}
            testPrefix="calc-size"
            options={(Object.keys(PAPER_SIZES) as PaperSize[]).map((s) => ({
              value: s,
              label: PAPER_SIZE_LABELS[s],
              extra: PAPER_SIZES[s] > 0 ? `+${formatRp(PAPER_SIZES[s])}/hl` : undefined,
            }))}
          />
        </div>

        <div className="space-y-1.5">
          <Label>Tipe Kertas</Label>
          <ChipGroup
            value={paperType}
            onChange={setPaperType}
            testPrefix="calc-paper"
            options={(Object.keys(PAPER_TYPES) as PaperType[]).map((t) => ({
              value: t,
              label: PAPER_TYPE_LABELS[t],
              extra: PAPER_TYPES[t] > 0 ? `+${formatRp(PAPER_TYPES[t])}/hl` : undefined,
            }))}
          />
        </div>

        <div className="space-y-1.5">
          <Label>Mode Cetak</Label>
          <ChipGroup
            value={printMode}
            onChange={setPrintMode}
            testPrefix="calc-mode"
            options={(Object.keys(PRINT_MODES) as PrintMode[]).map((m) => ({
              value: m,
              label: PRINT_MODE_LABELS[m],
              extra: `Rp ${PRINT_MODES[m].toLocaleString("id-ID")}/hl`,
            }))}
          />
        </div>

        <div className="space-y-1.5">
          <Label>Jilid / Finishing</Label>
          <ChipGroup
            value={finishing}
            onChange={setFinishing}
            testPrefix="calc-finishing"
            options={(Object.keys(FINISHINGS) as Finishing[]).map((f) => ({
              value: f,
              label: FINISHING_LABELS[f],
              extra: FINISHINGS[f].price > 0 ? `+${formatRp(FINISHINGS[f].price)}` : undefined,
            }))}
          />
        </div>

        <div className="space-y-1.5">
          <Label>Pengambilan</Label>
          <ChipGroup
            value={delivery}
            onChange={setDelivery}
            testPrefix="calc-delivery"
            options={(Object.keys(DELIVERY_METHODS) as DeliveryMethod[]).map((d) => ({
              value: d,
              label: DELIVERY_LABELS[d],
            }))}
          />
        </div>

        <div className="space-y-2 rounded-xl border border-border bg-background/60 p-4 text-sm">
          <div className="flex justify-between text-muted-foreground">
            <span>
              Cetak ({draft.pages} hal × {draft.copies} × Rp {breakdown.per_page.toLocaleString("id-ID")})
            </span>
            <span data-testid="calc-subtotal">{formatRp(breakdown.subtotal)}</span>
          </div>
          <div className="flex justify-between text-muted-foreground">
            <span>Jilid / Finishing</span>
            <span data-testid="calc-finishing-price">{formatRp(breakdown.finishing_price)}</span>
          </div>
          <div className="flex justify-between text-muted-foreground">
            <span>Pengiriman</span>
            <span data-testid="calc-delivery-price">{formatRp(breakdown.delivery_price)}</span>
          </div>
          <div className="flex justify-between border-t border-border pt-2 text-base font-semibold">
            <span>Total Estimasi</span>
            <motion.span
              key={breakdown.total}
              initial={{ scale: 1.08, color: "#F59E0B" }}
              animate={{ scale: 1, color: "#F1F5F9" }}
              transition={{ type: "spring", stiffness: 300, damping: 20 }}
              data-testid="calc-total"
            >
              {formatRp(breakdown.total)}
            </motion.span>
          </div>
        </div>

        <Link
          to="/order"
          className={buttonVariants({ size: "lg", className: "w-full" })}
          data-testid="calc-cta-order"
        >
          <UploadCloud className="size-4" />
          Cetak Sekarang
        </Link>
      </CardContent>
    </Card>
  );
}

const FEATURES = [
  {
    icon: UploadCloud,
    title: "Upload & Pilih Spesifikasi",
    desc: "Unggah PDF/DOCX, tentukan halaman, kertas, warna, dan salinan langsung dari HP atau laptop.",
  },
  {
    icon: Truck,
    title: "Diantar atau Ambil Sendiri",
    desc: "Gratis ongkir kalau ambil di gerai kampus, atau pesan kurir antar ke kost radius 5 km.",
  },
  {
    icon: Wallet,
    title: "Bayar Online atau COD",
    desc: "QRIS & transfer bank (simulasi) untuk bayar cepat, atau COD saat barang sampai tangan.",
  },
  {
    icon: BookOpen,
    title: "Jilid Lengkap",
    desc: "Hardcover skripsi emboss tinta emas, spiral kawat, sampai softcover lakban mika.",
  },
];

const FAQ = [
  {
    q: "Berapa lama proses cetaknya?",
    a: "Cetak biasa tanpa jilid selesai ±30 menit. Jilid lakban ±1 jam, spiral ±2 jam, dan hardcover skripsi maksimal 12 jam karena proses emboss tinta emas.",
  },
  {
    q: "Bagaimana kalau saya tidak bisa ke gerai?",
    a: "Pilih opsi kurir kampus saat memesan — pesanan diantar langsung ke kost atau titik kampus radius 5 km. Di luar radius tersedia ekspedisi reguler.",
  },
  {
    q: "Apakah bisa bayar tunai?",
    a: "Bisa. Pilih COD saat checkout dan bayar tunai saat pesanan diambil atau diantar. Pembayaran online (QRIS/transfer) berupa simulasi di aplikasi ini.",
  },
  {
    q: "Bagaimana file skripsi saya dijaga?",
    a: "Berkas hanya diakses untuk keperluan cetak dan tidak dibagikan ke pihak lain. Setelah pesanan selesai, berkas segera dihapus dari antrean.",
  },
];

export default function Home() {
  return (
    <div className="min-h-[calc(100svh-4rem)]">
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-border">
        <div
          className="absolute inset-0 bg-cover bg-center opacity-25"
          style={{ backgroundImage: `url(${HERO_IMAGE})` }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#0B0F17]/85 via-[#0B0F17]/90 to-[#0B0F17]" />
        <div className="relative mx-auto grid max-w-6xl items-start gap-12 px-4 py-16 lg:grid-cols-[1.05fr_0.95fr] lg:py-24">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: "easeOut" }}
            className="space-y-6"
          >
            <span className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
              <Printer className="size-3.5" /> Jasa Print & Jilid Kampus
            </span>
            <h1 className="text-4xl font-bold leading-tight tracking-tight sm:text-5xl">
              Cetak Skripsi, Tugas & Dokumen Kuliah Jadi{" "}
              <span className="text-primary">Praktis</span>
            </h1>
            <p className="max-w-xl text-lg text-muted-foreground">
              Upload berkas dari kost, pilih jilid & kertas, ambil di gerai atau diantar langsung
              ke depan pintu. Tanpa antre, bayar online atau COD.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link to="/order" className={buttonVariants({ size: "lg" })} data-testid="hero-cta-order">
                Mulai Cetak Sekarang
              </Link>
              <a
                href={waLink(STORE.whatsapp, "Halo Admin Cetakin! Saya mau tanya-tanya dulu ya.")}
                target="_blank"
                rel="noreferrer"
                className={buttonVariants({ variant: "outline", size: "lg" })}
                data-testid="hero-cta-whatsapp"
              >
                <MessageCircle className="size-4" /> Tanya Admin
              </a>
            </div>
            <dl className="grid max-w-md grid-cols-3 gap-4 pt-4">
              {[
                { label: "Halaman dicetak", value: "12.500+" },
                { label: "Rating mahasiswa", value: "4.8/5" },
                { label: "Siap tercepat", value: "30 mnt" },
              ].map((stat) => (
                <div key={stat.label} className="rounded-xl border border-border bg-card/70 p-3">
                  <dt className="text-xs text-muted-foreground">{stat.label}</dt>
                  <dd className="text-lg font-bold text-primary">{stat.value}</dd>
                </div>
              ))}
            </dl>
          </motion.div>
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.15, ease: "easeOut" }}
          >
            <PriceCalculator />
          </motion.div>
        </div>
      </section>

      {/* Fitur */}
      <section className="mx-auto max-w-6xl px-4 py-16">
        <h2 className="text-3xl font-bold tracking-tight">Semua Ada, Cuma Lewat Satu Website</h2>
        <p className="mt-2 max-w-2xl text-muted-foreground">
          Dirancang khusus untuk ritme kuliah: tugas mendadak, skripsi mendekati deadline, dan
          ongkos yang harus dihitung.
        </p>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((feature, i) => (
            <motion.div
              key={feature.title}
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.35, delay: i * 0.05 }}
            >
              <Card className="h-full transition-transform hover:scale-[1.02]">
                <CardContent className="space-y-3 p-5">
                  <span className="flex size-10 items-center justify-center rounded-xl bg-primary/15 text-primary">
                    <feature.icon className="size-5" />
                  </span>
                  <h3 className="font-semibold">{feature.title}</h3>
                  <p className="text-sm text-muted-foreground">{feature.desc}</p>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Jilid */}
      <section className="border-y border-border bg-card/40 py-16">
        <div className="mx-auto max-w-6xl px-4">
          <h2 className="text-3xl font-bold tracking-tight">Pilihan Jilid & Finishing</h2>
          <p className="mt-2 max-w-2xl text-muted-foreground">
            Dari stapler cepat sampai hardcover skripsi emboss tinta emas — semua dikerjakan
            in-house di gerai.
          </p>
          <div className="mt-8 grid gap-5 md:grid-cols-3">
            {(
              [
                {
                  key: "HARDCOVER_SKRIPSI",
                  desc: "Cover keras dengan emboss tinta emas untuk skripsi & laporan akhir.",
                  image: FINISHING_IMAGES.HARDCOVER_SKRIPSI,
                },
                {
                  key: "SPIRAL_KAWAT",
                  desc: "Spiral kawat + mika bening, populer untuk laporan praktikum.",
                  image: FINISHING_IMAGES.SPIRAL_KAWAT,
                },
              ] as const
            ).map((item) => (
              <Card key={item.key} className="overflow-hidden">
                <div className="h-44 w-full bg-cover bg-center" style={{ backgroundImage: `url(${item.image})` }} />
                <CardContent className="space-y-2 p-5">
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold">{FINISHINGS[item.key].name.split(" (")[0]}</h3>
                    <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-sm font-semibold text-amber-400">
                      {formatRp(FINISHINGS[item.key].price)}
                    </span>
                  </div>
                  <p className="text-sm text-muted-foreground">{item.desc}</p>
                  <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Clock className="size-3.5" /> Estimasi {FINISHINGS[item.key].eta_hours} jam
                  </p>
                </CardContent>
              </Card>
            ))}
            <Card className="flex h-full flex-col justify-between">
              <CardContent className="space-y-2 p-5">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold">Softcover / Lakban Mika</h3>
                  <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-sm font-semibold text-amber-400">
                    {formatRp(FINISHINGS.LAKBAN_MIKA.price)}
                  </span>
                </div>
                <p className="text-sm text-muted-foreground">
                  Pilihan ekonomis untuk tugas harian dan laporan cepat selesai.
                </p>
                <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Clock className="size-3.5" /> Estimasi 1 jam
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Cara kerja */}
      <section className="mx-auto max-w-6xl px-4 py-16">
        <h2 className="text-3xl font-bold tracking-tight">Cara Kerjanya</h2>
        <ol className="mt-8 grid gap-4 md:grid-cols-4">
          {[
            { title: "Upload Berkas", desc: "PDF atau DOCX, tulis perkiraan jumlah halaman." },
            { title: "Pilih Spesifikasi", desc: "Kertas, warna, bolak-balik, dan jilid." },
            { title: "Atur Ambil & Bayar", desc: "Ambil sendiri / diantar, online / COD." },
            { title: "Terima & Lacak", desc: "Pantau status cetak lewat nomor pesanan." },
          ].map((step, i) => (
            <li key={step.title} className="relative rounded-2xl border border-border bg-card p-5">
              <span className="font-mono text-3xl font-bold text-primary/40">0{i + 1}</span>
              <h3 className="mt-2 font-semibold">{step.title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{step.desc}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* FAQ */}
      <section className="mx-auto max-w-3xl px-4 pb-20">
        <h2 className="text-3xl font-bold tracking-tight">Pertanyaan Umum</h2>
        <div className="mt-6 space-y-3">
          {FAQ.map((item) => (
            <details
              key={item.q}
              className="group rounded-xl border border-border bg-card px-5 py-4 [&_summary::-webkit-details-marker]:hidden"
            >
              <summary className="flex cursor-pointer items-center justify-between gap-4 font-medium">
                {item.q}
                <CheckCircle2 className="size-4 shrink-0 text-primary transition-transform group-open:rotate-90" />
              </summary>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{item.a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border bg-card/40">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:grid-cols-3">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                <Printer className="size-4" />
              </span>
              <span className="font-bold">
                Cetak<span className="text-primary">in</span>
              </span>
            </div>
            <p className="text-sm text-muted-foreground">
              Jasa print & jilid andalan mahasiswa. Cepat, murah, dan bisa diandalkan saat
              deadline.
            </p>
          </div>
          <div className="space-y-2 text-sm">
            <h3 className="font-semibold">Gerai</h3>
            <p className="flex items-start gap-2 text-muted-foreground">
              <MapPin className="mt-0.5 size-4 shrink-0" /> {STORE.address}
            </p>
            <p className="flex items-start gap-2 text-muted-foreground">
              <Clock className="mt-0.5 size-4 shrink-0" /> {STORE.hours}
            </p>
          </div>
          <div className="space-y-2 text-sm">
            <h3 className="font-semibold">Kontak & Jaminan</h3>
            <a
              href={waLink(STORE.whatsapp, "Halo Admin Cetakin!")}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-2 text-muted-foreground hover:text-foreground"
            >
              <MessageCircle className="size-4" /> WhatsApp Admin
            </a>
            <p className="flex items-center gap-2 text-muted-foreground">
              <ShieldCheck className="size-4" /> Berkas mahasiswa dijaga privasinya
            </p>
            <p className="flex items-center gap-2 text-muted-foreground">
              <FileText className="size-4" /> PDF, DOC, DOCX maksimal 20 MB
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
