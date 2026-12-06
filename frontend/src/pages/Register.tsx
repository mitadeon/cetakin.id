
import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { Loader2, Printer } from "lucide-react";

import { apiPost } from "@/lib/api";
import { apiErrorMessage } from "@/lib/format";
import { beginSession } from "@/lib/session";
import type { User } from "@/lib/types";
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

type RegisterPayload = {
  name: string;
  phone: string;
  email: string;
  password: string;
};

export default function Register() {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const navigate = useNavigate();
  const [params] = useSearchParams();

  const mutation = useMutation<User, Error, RegisterPayload>({
    mutationFn: (body: RegisterPayload): Promise<User> =>
      apiPost<User>("/auth/register", body),

    onSuccess: (user: User) => {
      beginSession();
      toast.success(`Akun dibuat! Selamat datang, ${user.name}`);
      navigate(params.get("next") || "/order");
    },

    onError: (error: Error) => {
      toast.error(apiErrorMessage(error));
    },
  });

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const payload: RegisterPayload = {
      name,
      phone,
      email,
      password,
    };

    mutation.mutate(payload);
  };

  return (
    <div className="mx-auto grid min-h-[calc(100svh-4rem)] max-w-6xl items-center gap-10 px-4 py-12 lg:grid-cols-2">
      <section className="hidden lg:block">
        <span className="inline-flex items-center gap-2 rounded-full border border-border bg-secondary/60 px-3 py-1 text-xs font-medium uppercase tracking-[0.15em] text-primary">
          <Printer className="size-3.5" />
          Cetakin
        </span>

        <h1 className="mt-6 text-4xl font-bold tracking-tight">
          Satu akun, semua kebutuhan cetak kuliah.
        </h1>

        <p className="mt-4 max-w-md text-muted-foreground">
          Daftar dengan nomor WhatsApp aktif agar admin bisa mengonfirmasi
          pesanan jilid dan pengirimanmu dengan cepat.
        </p>
      </section>

      <Card className="mx-auto w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-2xl" data-testid="register-title">
            Daftar Akun
          </CardTitle>

          <CardDescription>
            Gratis, cuma butuh email dan nomor WhatsApp.
          </CardDescription>
        </CardHeader>

        <CardContent>
          <form className="space-y-4" onSubmit={handleSubmit}>
            <div className="space-y-2">
              <Label htmlFor="register-name">Nama Lengkap</Label>
              <Input
                id="register-name"
                placeholder="Budi Santoso"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                minLength={2}
                data-testid="register-name-input"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="register-phone">Nomor WhatsApp</Label>
              <Input
                id="register-phone"
                type="tel"
                placeholder="0812xxxxxxx"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                required
                minLength={8}
                data-testid="register-phone-input"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="register-email">Email</Label>
              <Input
                id="register-email"
                type="email"
                placeholder="mahasiswa@kampus.ac.id"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                data-testid="register-email-input"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="register-password">Password</Label>
              <Input
                id="register-password"
                type="password"
                placeholder="Minimal 6 karakter"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={6}
                data-testid="register-password-input"
              />
            </div>

            <Button
              type="submit"
              className="w-full"
              disabled={mutation.isPending}
              data-testid="register-submit-button"
            >
              {mutation.isPending ? (
                <Loader2 className="size-4 animate-spin" />
              ) : null}
              Daftar
            </Button>
          </form>

          <p className="mt-4 text-center text-sm text-muted-foreground">
            Sudah punya akun?{" "}
            <Link
              to="/login"
              className="text-primary hover:underline"
              data-testid="register-to-login-link"
            >
              Masuk di sini
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
