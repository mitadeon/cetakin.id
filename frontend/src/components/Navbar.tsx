import { Link, NavLink, useNavigate } from "react-router-dom";
import { LogOut, Printer, UserRound } from "@/lib/lucide-react";

import { endSession } from "@/lib/session";
import { useMe } from "@/lib/useMe";
import { Button } from "@/components/ui/button";

export default function Navbar() {
  const { data: me } = useMe();
  const navigate = useNavigate();

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `rounded-lg px-3 py-2 text-sm transition-colors ${
      isActive ? "bg-secondary text-foreground" : "text-muted-foreground hover:text-foreground"
    }`;

  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-border bg-background/85 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4">
        <Link to="/" className="flex items-center gap-2.5" data-testid="nav-logo">
          <span className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <Printer className="size-5" />
          </span>
          <span className="text-lg font-bold tracking-tight">
            Cetak<span className="text-primary">in</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          <NavLink to="/" className={linkClass} end>
            Beranda
          </NavLink>
          <NavLink to="/order" className={linkClass}>
            Cetak Sekarang
          </NavLink>
          {me && (
            <NavLink to="/orders" className={linkClass}>
              Pesanan Saya
            </NavLink>
          )}
          {me?.role === "admin" && (
            <NavLink to="/admin" className={linkClass}>
              Admin
            </NavLink>
          )}
        </nav>

        <div className="flex items-center gap-2">
          {me ? (
            <>
              <span
                className="hidden max-w-36 truncate text-sm text-muted-foreground sm:block"
                data-testid="nav-user-name"
              >
                <UserRound className="mr-1 inline size-4 align-[-2px]" />
                {me.name}
              </span>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => void endSession()}
                data-testid="nav-logout-button"
              >
                <LogOut className="size-4" />
                <span className="hidden sm:inline">Keluar</span>
              </Button>
            </>
          ) : (
            <>
              <Button variant="ghost" size="sm" onClick={() => navigate("/login")} data-testid="nav-login-button">
                Masuk
              </Button>
              <Button size="sm" onClick={() => navigate("/register")} data-testid="nav-register-button">
                Daftar
              </Button>
            </>
          )}
          <Button size="sm" className="hidden md:inline-flex" onClick={() => navigate("/order")} data-testid="nav-cta-order">
            Mulai Cetak
          </Button>
        </div>
      </div>
    </header>
  );
}
