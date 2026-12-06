import { Link, Route, Routes } from "react-router-dom";
import Navbar from "@/components/Navbar";
import Home from "@/pages/Home";
import Login from "@/pages/Login";
import Register from "@/pages/Register";
import OrderWizard from "@/pages/Order";
import Orders from "@/pages/Orders";
import OrderDetail from "@/pages/OrderDetail";
import Admin from "@/pages/Admin";
import { Toaster } from "@/components/ui/sonner";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-24">
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl">Halaman tidak ditemukan</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="mb-4 text-muted-foreground">
            Alamat yang kamu tuju tidak ada. Kembali ke beranda untuk mulai mencetak.
          </p>
          <Link to="/" className={buttonVariants({})} data-testid="notfound-home-button">
            Ke Beranda
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}

// One <Route> per page in src/pages; BrowserRouter already wraps this in main.tsx.
export default function App() {
  return (
    <div className="min-h-svh bg-background text-foreground">
      <Navbar />
      <main className="pt-16">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/order" element={<OrderWizard />} />
          <Route path="/orders" element={<Orders />} />
          <Route path="/orders/:id" element={<OrderDetail />} />
          <Route path="/admin" element={<Admin />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <Toaster theme="dark" />
    </div>
  );
}
