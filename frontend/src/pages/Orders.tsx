
import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Plus, Printer } from "lucide-react";

import { apiGet } from "@/lib/api";
import {
  formatDateTime,
  formatRp,
  STATUS_BADGE_CLASS,
  STATUS_LABELS,
} from "@/lib/format";
import {
  DELIVERY_LABELS,
  FINISHING_LABELS,
  PAPER_SIZE_LABELS,
  PRINT_MODE_SHORT,
} from "@/lib/pricing";
import type { Order, OrderStatus } from "@/lib/types";
import { useMe } from "@/lib/useMe";
import { buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

const GROUPS: {
  key: string;
  label: string;
  match: (order: Order) => boolean;
}[] = [
  { key: "ALL", label: "Semua", match: () => true },
  {
    key: "UNPAID",
    label: "Perlu Bayar",
    match: (order) => order.payment_status === "UNPAID",
  },
  {
    key: "PROCESS",
    label: "Diproses",
    match: (order) =>
      ["ANTREAN_CETAK", "SEDANG_DICETAK", "FINISHING"].includes(
        order.status
      ),
  },
  {
    key: "READY",
    label: "Siap",
    match: (order) =>
      ["SIAP_DIAMBIL", "SEDANG_DIANTAR"].includes(order.status),
  },
  {
    key: "DONE",
    label: "Selesai",
    match: (order) => order.status === "SELESAI",
  },
];

function LoginPrompt() {
  return (
    <div className="mx-auto max-w-md px-4 py-24">
      <Card>
        <CardContent className="space-y-4 p-8 text-center">
          <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-primary/15 text-primary">
            <Printer className="size-6" />
          </span>

          <h2 className="text-2xl font-bold">Lacak Pesananmu</h2>

          <p className="text-muted-foreground">
            Masuk untuk melihat semua pesanan cetak beserta status terbarunya.
          </p>

          <div className="flex justify-center gap-3 pt-2">
            <Link
              to="/login?next=/orders"
              className={buttonVariants({})}
              data-testid="orders-login-link"
            >
              Masuk
            </Link>

            <Link
              to="/register?next=/orders"
              className={buttonVariants({ variant: "outline" })}
              data-testid="orders-register-link"
            >
              Daftar
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default function Orders() {
  const { data: me, isLoading: meLoading } = useMe();
  const [group, setGroup] = useState("ALL");

  const {
    data: orders = [],
    isLoading,
    isError,
  } = useQuery<Order[], Error>({
    queryKey: ["orders"],
    queryFn: (): Promise<Order[]> => apiGet<Order[]>("/orders"),
    enabled: !!me,
  });

  if (meLoading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-24">
        <div className="h-8 w-56 animate-pulse rounded-lg bg-secondary" />
      </div>
    );
  }

  if (!me) return <LoginPrompt />;

  const activeGroup =
    GROUPS.find((item) => item.key === group) ?? GROUPS[0];

  const filtered: Order[] = orders.filter(activeGroup.match);

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            Pesanan Saya
          </h1>
          <p className="mt-1 text-muted-foreground">
            Pantau status cetak & jilid semua pesananmu.
          </p>
        </div>

        <Link
          to="/order"
          className={buttonVariants({})}
          data-testid="orders-new-order-link"
        >
          <Plus className="size-4" />
          Pesan Cetak
        </Link>
      </div>

      <Tabs value={group} onValueChange={setGroup} className="mb-6">
        <TabsList className="flex-wrap" data-testid="orders-filter-tabs">
          {GROUPS.map((item) => (
            <TabsTrigger
              key={item.key}
              value={item.key}
              data-testid={`orders-tab-${item.key}`}
            >
              {item.label}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      {isError ? (
        <Card>
          <CardContent className="p-8 text-center text-muted-foreground">
            Tidak dapat memuat pesanan saat ini. Coba muat ulang halaman.
          </CardContent>
        </Card>
      ) : isLoading ? (
        <div className="space-y-3">
          {[0, 1, 2].map((item) => (
            <div
              key={item}
              className="h-24 animate-pulse rounded-2xl bg-secondary/60"
            />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 p-10 text-center">
            <Printer className="size-8 text-muted-foreground" />

            <p className="text-muted-foreground">
              {group === "ALL"
                ? "Belum ada pesanan. Yuk mulai cetak dokumen pertamamu!"
                : "Tidak ada pesanan pada filter ini."}
            </p>

            <Link
              to="/order"
              className={buttonVariants({ variant: "outline" })}
              data-testid="orders-empty-cta"
            >
              Mulai Cetak
            </Link>
          </CardContent>
        </Card>
      ) : (
        <ul className="space-y-3">
          {filtered.map((order: Order) => (
            <li key={order.id}>
              <Link
                to={`/orders/${order.id}`}
                data-testid={`order-card-${order.code}`}
              >
                <Card className="transition-transform hover:scale-[1.01]">
                  <CardContent className="flex flex-wrap items-center justify-between gap-4 p-5">
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2">
                        <span
                          className="font-mono font-semibold text-primary"
                          data-testid="order-card-code"
                        >
                          {order.code}
                        </span>

                        <Badge
                          variant="outline"
                          className={cn(
                            "text-xs",
                            STATUS_BADGE_CLASS[order.status as OrderStatus]
                          )}
                          data-testid="order-card-status"
                        >
                          {STATUS_LABELS[order.status as OrderStatus]}
                        </Badge>
                      </div>

                      <p
                        className="truncate text-sm text-muted-foreground"
                        data-testid="order-card-specs"
                      >
                        {PAPER_SIZE_LABELS[order.specs.paper_size]} •{" "}
                        {PRINT_MODE_SHORT[order.specs.print_mode]} •{" "}
                        {order.specs.pages} hal × {order.specs.copies} •{" "}
                        {FINISHING_LABELS[order.specs.finishing]} •{" "}
                        {DELIVERY_LABELS[order.delivery_method]}
                      </p>

                      <p className="text-xs text-muted-foreground">
                        {formatDateTime(order.created_at)}
                      </p>
                    </div>

                    <div className="text-right">
                      <p
                        className="text-lg font-bold"
                        data-testid="order-card-total"
                      >
                        {formatRp(order.total)}
                      </p>

                      <p className="text-xs text-muted-foreground">
                        {order.payment_method === "ONLINE"
                          ? "Bayar Online"
                          : "COD"}
                        {order.payment_status === "PAID"
                          ? " • Lunas"
                          : " • Belum Bayar"}
                      </p>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
