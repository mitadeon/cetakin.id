"""Buat akun admin + mahasiswa demo di MySQL. Aman dijalankan berulang kali.

Cara pakai: python seed.py   (atau import database/cetakin.sql lewat phpMyAdmin)
"""

import asyncio
from datetime import datetime, timezone

from lib.auth import hash_password
from lib.db import close_db, execute, fetch_one, init_db

ACCOUNTS = [
    {
        "id": "seed-admin-cetakin",
        "name": "Admin Cetakin",
        "email": "admin@cetakin.id",
        "phone": "6281234567890",
        "role": "admin",
        "password": "admin123",
    },
    {
        "id": "seed-demo-mahasiswa",
        "name": "Mahasiswa Demo",
        "email": "mahasiswa@cetakin.id",
        "phone": "6289876543210",
        "role": "user",
        "password": "demo1234",
    },
]


async def main() -> None:
    await init_db()
    for account in ACCOUNTS:
        if await fetch_one("SELECT id FROM users WHERE email = %s", (account["email"],)):
            print(f"[lewati] {account['email']} sudah ada")
            continue
        await execute(
            "INSERT INTO users (id, name, email, phone, role, password_hash, created_at) "
            "VALUES (%s, %s, %s, %s, %s, %s, %s)",
            (
                account["id"],
                account["name"],
                account["email"],
                account["phone"],
                account["role"],
                hash_password(account["password"]),
                datetime.now(timezone.utc).replace(tzinfo=None),
            ),
        )
        print(f"[ok] {account['email']} dibuat ({account['role']})")
    await close_db()


if __name__ == "__main__":
    asyncio.run(main())
