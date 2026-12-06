# Cetakin — Panduan Menjalankan dengan MySQL XAMPP

Website jasa print & jilid mahasiswa: upload berkas, pilih jilid (hardcover, spiral,
lakban mika), ambil di gerai atau diantar, bayar online (simulasi) atau COD, plus dasbor admin.

## Isi folder
- `backend/`  — API Python (FastAPI) yang terhubung ke MySQL
- `frontend/` — tampilan website (React + Vite)
- `database/cetakin.sql` — file database siap import di phpMyAdmin

## 1. Yang perlu dipasang dulu
1. **XAMPP** — https://www.apachefriends.org
2. **Python 3.11 atau lebih baru** — https://www.python.org (saat instal, centang *Add Python to PATH*)
3. **Node.js 20 atau lebih baru** — https://nodejs.org
4. **Yarn** — buka Command Prompt lalu jalankan: `npm install -g yarn`

## 2. Siapkan database (XAMPP)
1. Buka **XAMPP Control Panel**, klik **Start** pada **MySQL** (dan **Apache** bila ingin memakai phpMyAdmin).
2. Buka http://localhost/phpmyadmin
3. Klik tab **Import** → **Choose File** → pilih `database/cetakin.sql` → klik **Go** (atau **Import**).
4. Database `cetakin` akan muncul dengan tabel `users`, `orders`, dan `order_history`.

> Tidak sempat import? Backend juga otomatis membuat database & tabel saat pertama dijalankan.
> Akun demo lalu bisa dibuat dengan `python seed.py` (langkah 3).

## 3. Jalankan backend
Buka Command Prompt di folder `backend`:

```
python -m venv venv
venv\Scripts\activate          (Mac/Linux: source venv/bin/activate)
pip install -r requirements.txt
copy .env.example .env         (Mac/Linux: cp .env.example .env)
python seed.py                 (opsional, bila tidak import file SQL)
python -m uvicorn server:app --reload --port 8001
```

Jika MySQL XAMPP kamu memakai password, isi `MYSQL_PASSWORD=` di file `backend/.env`.
Cek berhasil: buka http://localhost:8001/api/pricing — harus tampil data harga.

## 4. Jalankan frontend
Buka Command Prompt **baru** di folder `frontend`:

```
yarn install
yarn dev
```

Buka **http://localhost:3000** di browser. Biarkan kedua jendela Command Prompt tetap terbuka.

## 5. Akun untuk mencoba
| Peran | Email | Password |
|---|---|---|
| Admin gerai | admin@cetakin.id | admin123 |
| Mahasiswa demo | mahasiswa@cetakin.id | demo1234 |

Halaman admin ada di http://localhost:3000/admin

## Catatan penting
- **Pembayaran online masih SIMULASI** — tombol "Bayar Sekarang" langsung menandai lunas tanpa uang sungguhan.
- Nomor WhatsApp & alamat gerai masih contoh. Ubah di `backend/lib/pricing.py` dan `frontend/src/lib/pricing.ts` (bagian `STORE`).
- Berkas yang diupload pelanggan tersimpan di folder `backend/uploads/`.
- Sebelum dipakai sungguhan, ganti `SESSION_SECRET` di `backend/.env` dengan teks acak yang panjang.

## Masalah umum
- **`Can't connect to MySQL server`** → MySQL di XAMPP belum di-Start, atau port bukan 3306 (cek `MYSQL_PORT`).
- **`Access denied for user 'root'`** → isi `MYSQL_PASSWORD` di `backend/.env` sesuai password MySQL kamu.
- **Halaman tampil tapi login gagal / data kosong** → backend (langkah 3) belum berjalan di port 8001.
- **Port 3000 atau 8001 sudah dipakai** → tutup aplikasi lain yang memakai port itu, lalu jalankan ulang.
