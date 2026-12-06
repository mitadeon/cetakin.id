
import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { Loader2, Printer } from "lucide-react";

import { apiPost } from "@/lib/api";
import { apiErrorMessage } from "@/lib/format";
import { beginSession } from "@/lib/session";
import type { User } from "@/lib/types";
import { useMe } from "@/lib/useMe";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const PERKS = [
  "Upload berkas dari kost, tanpa antre di gerai",
  "Pilih jilid hardcover, spiral, atau lakban mika",
  "Ambil sendiri atau diantar ke depan pintu",
  "Bayar online (QRIS) atau COD di tempat",
];

type LoginPayload = {
  email: string;
  password: string;
};

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { data: me } = useMe();

  const mutation = useMutation<User, Error, LoginPayload>({
    mutationFn: (body: LoginPayload) =>
      apiPost<User>("/auth/login", body),

    onSuccess: (user: User) => {
      beginSession();

      toast.success(`Selamat datang, ${user.name}!`);

      const next = params.get("next");

      navigate(
        next || (user.role === "admin" ? "/admin" : "/order")
      );
    },

    onError: (error: Error) => {
      toast.error(apiErrorMessage(error));
    },
  });

  return (
    <div className="mx-auto grid min-h-[calc(100svh-4rem)] max-w-6xl items-center gap-10 px-4 py-12 lg:grid-cols-2">
      <section className="hidden lg:block">
        <span className="inline-flex items-center gap-2 rounded-full border border-border bg-secondary/60 px-3 py-1 text-xs font-medium uppercase tracking-[0.15em] text-primary">
          <Printer className="size-3.5" />
          Cetakin
        </span>

        <h1 className="mt-6 text-4xl font-bold tracking-tight">
          Print tugas & skripsi tanpa antre, langsung dari HP kamu.
        </h1>

        <ul className="mt-8 space-y-3">
          {PERKS.map((perk) => (
            <li
              key={perk}
              className="flex items-start gap-3 text-muted-foreground"
            >
              <span className="mt-1.5 size-2 shrink-0 rounded-full bg-primary" />
              {perk}
            </li>
          ))}
        </ul>
      </section>

      <Card className="mx-auto w-full max-w-md">
        <CardHeader>
          <CardTitle
            className="text-2xl"
            data-testid="login-title"
          >
            Masuk ke Cetakin
          </CardTitle>

          <CardDescription>
            Gunakan email yang kamu daftarkan untuk memesan cetakan.
          </CardDescription>
        </CardHeader>

        <CardContent>
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              mutation.mutate({ email, password });
            }}
          >
            <div className="space-y-2">
              <Label htmlFor="login-email">Email</Label>

              <Input
                id="login-email"
                type="email"
                placeholder="mahasiswa@kampus.ac.id"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                data-testid="login-email-input"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="login-password">Password</Label>

              <Input
                id="login-password"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                data-testid="login-password-input"
              />
            </div>

            <Button
              type="submit"
              className="w-full"
              disabled={mutation.isPending}
              data-testid="login-submit-button"
            >
              {mutation.isPending ? (
                <Loader2 className="size-4 animate-spin" />
              ) : null}
              Masuk
            </Button>
          </form>

          <p className="mt-4 text-center text-sm text-muted-foreground">
            Belum punya akun?{" "}
            <Link
              to="/register"
              className="text-primary hover:underline"
              data-testid="login-to-register-link"
            >
              Daftar gratis
            </Link>
          </p>

          {me ? (
            <p className="mt-2 text-center text-xs text-muted-foreground">
              Kamu sudah masuk sebagai {me.name}.
            </p>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
