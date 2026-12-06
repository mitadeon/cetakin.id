
import { useState } from "react";
import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { toast } from "sonner";
import {
  Download,
  Lock,
  MessageCircle,
  Wallet,
} from "lucide-react";

import { apiGet, apiPatch } from "@/lib/api";
import {
  apiErrorMessage,
  formatDateTime,
  formatRp,
  STATUS_BADGE_CLASS,
  STATUS_LABELS,
  waLink,
} from "@/lib/format";
import {
  DELIVERY_LABELS,
  FINISHING_LABELS,
  PAPER_SIZE_LABELS,
  PRINT_MODE_SHORT,
  STATUS_FLOW,
  STORE,
} from "@/lib/pricing";
import type {
  AdminStats,
  Order,
  OrderStatus,
  PaymentStatus,
} from "@/lib/types";
import { useMe } from "@/lib/useMe";

import {
  Button,
  buttonVariants,
} from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Tabs,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

type OrderGroup = {
  key: string;
  label: string;
  match: (order: Order) => boolean;
};

type UpdateOrderVariables = {
  id: string;
  body: {
    status?: OrderStatus;
    payment_status?: PaymentStatus;
  };
};

const GROUPS: OrderGroup[] = [
  {
    key: "ALL",
    label: "Semua",
    match: () => true,
  },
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

export default function Admin() {
  const { data: me, isLoading: meLoading } = useMe();
  const queryClient = useQueryClient();

  const [group, setGroup] = useState<string>("ALL");

  const isAdmin = me?.role === "admin";

  // Mengambil daftar pesanan admin
  const {
    data: orders,
    isLoading: ordersLoading,
    isError: ordersError,
  } = useQuery<Order[], Error>({
    queryKey: ["admin-orders"],
    queryFn: () => apiGet<Order[]>("/admin/orders"),
    enabled: Boolean(isAdmin),
  });

  // Mengambil statistik dashboard
  const { data: stats } = useQuery<AdminStats, Error>({
    queryKey: ["admin-stats"],
    queryFn: () => apiGet<AdminStats>("/admin/stats"),
    enabled: Boolean(isAdmin),
  });

  // Mengubah status pesanan atau pembayaran
  const updateMutation = useMutation<
    Order,
    Error,
    UpdateOrderVariables
  >({
    mutationFn: ({ id, body }: UpdateOrderVariables) =>
      apiPatch<Order>(`/admin/orders/${id}`, body),

    onSuccess: (updated: Order) => {
      toast.success(`Pesanan ${updated.code} diperbarui`);

      queryClient.invalidateQueries({
        queryKey: ["admin-orders"],
      });

      queryClient.invalidateQueries({
        queryKey: ["admin-stats"],
      });

      queryClient.invalidateQueries({
        queryKey: ["order", updated.id],
      });

      queryClient.invalidateQueries({
        queryKey: ["orders"],
      });
    },

    onError: (error: Error) => {
      toast.error(apiErrorMessage(error));
    },
  });

  // Tampilan loading
  if (meLoading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-24">
        <div className="h-8 w-64 animate-pulse rounded-lg bg-secondary" />
      </div>
    );
  }

  // Pembatasan akses admin
  if (!isAdmin) {
    return (
      <div className="mx-auto max-w-md px-4 py-24">
        <Card>
          <CardContent className="space-y-4 p-8 text-center">
            <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-primary/15 text-primary">
              <Lock className="size-6" />
            </span>

            <h2 className="text-2xl font-bold">
              Khusus Admin Gerai
            </h2>

            <p className="text-muted-foreground">
              Halaman ini untuk operator toko. Masuk dengan akun
              admin untuk mengelola antrean cetak.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Filter pesanan
  const activeGroup =
    GROUPS.find((item) => item.key === group) ?? GROUPS[0];

  const filtered: Order[] = (orders ?? []).filter(
    (order: Order) => activeGroup.match(order)
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-3xl font-bold tracking-tight">
          Dasbor Admin Gerai
        </h1>

        <p className="mt-1 text-muted-foreground">
          Antrean cetak masuk, status pembayaran, dan pelacakan
          pengiriman.
        </p>
      </div>

      {/* Statistik */}
      <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            label: "Total Pesanan",
            value: stats?.total_orders ?? "—",
            testId: "admin-stat-total",
          },
          {
            label: "Pendapatan Online (Lunas)",
            value:
              typeof stats?.online_revenue === "number"
                ? formatRp(stats.online_revenue)
                : "—",
            testId: "admin-stat-online",
          },
          {
            label: "COD Belum Tertagih",
            value:
              typeof stats?.cod_pending === "number"
                ? formatRp(stats.cod_pending)
                : "—",
            testId: "admin-stat-cod",
          },
          {
            label: "Sedang Aktif",
            value: stats?.active_orders ?? "—",
            testId: "admin-stat-active",
          },
        ].map((card) => (
          <Card key={card.label}>
            <CardContent className="p-5">
              <p className="text-sm text-muted-foreground">
                {card.label}
              </p>

              <p
                className="mt-1 text-2xl font-bold text-primary"
                data-testid={card.testId}
              >
                {card.value}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Filter */}
      <Tabs
        value={group}
        onValueChange={setGroup}
        className="mb-6"
      >
        <TabsList
          className="flex-wrap"
          data-testid="admin-filter-tabs"
        >
          {GROUPS.map((item) => (
            <TabsTrigger
              key={item.key}
              value={item.key}
              data-testid={`admin-tab-${item.key}`}
            >
              {item.label}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      {/* Daftar pesanan */}
      {ordersError ? (
        <Card>
          <CardContent className="p-8 text-center text-muted-foreground">
            Tidak dapat memuat pesanan saat ini. Coba muat ulang
            halaman.
          </CardContent>
        </Card>
      ) : ordersLoading ? (
        <div className="h-64 animate-pulse rounded-2xl bg-secondary/60" />
      ) : filtered.length === 0 ? (
        <Card>
          <CardContent className="p-10 text-center text-muted-foreground">
            Belum ada pesanan pada filter ini.
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-0">
            <Table data-testid="admin-orders-table">
              <TableHeader>
                <TableRow>
                  <TableHead>Pesanan</TableHead>
                  <TableHead>Mahasiswa</TableHead>
                  <TableHead>Spesifikasi</TableHead>
                  <TableHead>Total</TableHead>
                  <TableHead>Bayar</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Aksi</TableHead>
                </TableRow>
              </TableHeader>

              <TableBody>
                {filtered.map((order: Order) => (
                  <TableRow
                    key={order.id}
                    data-testid={`admin-row-${order.code}`}
                  >
                    {/* Informasi pesanan */}
                    <TableCell>
                      <p className="font-mono font-semibold text-primary">
                        {order.code}
                      </p>

                      <p className="text-xs text-muted-foreground">
                        {formatDateTime(order.created_at)}
                      </p>
                    </TableCell>

                    {/* Informasi mahasiswa */}
                    <TableCell>
                      <p className="font-medium">
                        {order.user_name}
                      </p>

                      <p className="text-xs text-muted-foreground">
                        {order.user_phone}
                      </p>
                    </TableCell>

                    {/* Spesifikasi cetak */}
                    <TableCell className="max-w-56">
                      <p className="truncate text-sm">
                        {PAPER_SIZE_LABELS[order.specs.paper_size]}
                        {" • "}
                        {PRINT_MODE_SHORT[order.specs.print_mode]}
                        {" • "}
                        {order.specs.pages} hal ×{" "}
                        {order.specs.copies}
                      </p>

                      <p className="truncate text-xs text-muted-foreground">
                        {FINISHING_LABELS[order.specs.finishing]}
                        {" • "}
                        {DELIVERY_LABELS[order.delivery_method]}
                      </p>
                    </TableCell>

                    {/* Total harga */}
                    <TableCell className="font-semibold">
                      {formatRp(order.total)}
                    </TableCell>

                    {/* Status pembayaran */}
                    <TableCell>
                      <div className="flex flex-col items-start gap-1.5">
                        <Badge
                          variant="outline"
                          className={cn(
                            order.payment_status === "PAID"
                              ? "border-[#059669]/40 bg-[#064E3B] text-[#6EE7B7]"
                              : "border-[#B45309]/40 bg-[#78350F] text-[#FDE68A]"
                          )}
                          data-testid={`admin-payment-badge-${order.code}`}
                        >
                          {order.payment_method === "ONLINE"
                            ? "Online"
                            : "COD"}
                          {" • "}
                          {order.payment_status === "PAID"
                            ? "Lunas"
                            : "Belum"}
                        </Badge>

                        {order.payment_status === "UNPAID" && (
                          <Button
                            variant="outline"
                            size="xs"
                            onClick={() =>
                              updateMutation.mutate({
                                id: order.id,
                                body: {
                                  payment_status: "PAID",
                                },
                              })
                            }
                            disabled={updateMutation.isPending}
                            data-testid={`admin-pay-button-${order.code}`}
                          >
                            <Wallet className="size-3.5" />
                            Tandai Lunas
                          </Button>
                        )}
                      </div>
                    </TableCell>

                    {/* Status pesanan */}
                    <TableCell>
                      <div className="flex flex-col gap-1.5">
                        <Badge
                          variant="outline"
                          className={cn(
                            "w-fit text-xs",
                            STATUS_BADGE_CLASS[order.status]
                          )}
                        >
                          {STATUS_LABELS[order.status]}
                        </Badge>

                        <Select
                          value={order.status}
                          onValueChange={(value: string) =>
                            updateMutation.mutate({
                              id: order.id,
                              body: {
                                status: value as OrderStatus,
                              },
                            })
                          }
                        >
                          <SelectTrigger
                            size="sm"
                            className="w-44"
                            data-testid={`admin-status-select-${order.code}`}
                          >
                            <SelectValue>
                              {(value: string) =>
                                STATUS_LABELS[value as OrderStatus] ??
                                value
                              }
                            </SelectValue>
                          </SelectTrigger>

                          <SelectContent>
                            {STATUS_FLOW.map((status) => (
                              <SelectItem
                                key={status}
                                value={status}
                                data-testid={`admin-status-option-${status}`}
                              >
                                {STATUS_LABELS[status as OrderStatus]}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </TableCell>

                    {/* Aksi */}
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <a
                          href={waLink(
                            order.user_phone.replace(/^0/, "62"),
                            `Halo ${order.user_name}! Pesanan cetak ${order.code} (${formatRp(order.total)}) di ${STORE.name} sedang kami proses ya.`
                          )}
                          target="_blank"
                          rel="noreferrer"
                          className={cn(
                            buttonVariants({
                              variant: "outline",
                              size: "icon-sm",
                            })
                          )}
                          data-testid={`admin-whatsapp-${order.code}`}
                          title="Chat WhatsApp mahasiswa"
                        >
                          <MessageCircle className="size-4" />
                        </a>

                        <a
                          href={order.file_url}
                          download={order.file_name}
                          className={cn(
                            buttonVariants({
                              variant: "outline",
                              size: "icon-sm",
                            })
                          )}
                          data-testid={`admin-download-${order.code}`}
                          title="Unduh berkas"
                        >
                          <Download className="size-4" />
                        </a>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
    </div>
  );
} 