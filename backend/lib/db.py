"""Koneksi MySQL (XAMPP) — pool aiomysql bersama untuk server.py, routers, dan seed.py."""

import os
import warnings
from pathlib import Path
from typing import Any, Optional, Sequence

import aiomysql
import pymysql
from dotenv import load_dotenv

from lib.schema import SCHEMA

# "CREATE ... IF NOT EXISTS" memunculkan Warning tidak berbahaya tiap start — sembunyikan.
warnings.filterwarnings("ignore", category=pymysql.Warning)

load_dotenv(Path(__file__).parent.parent / ".env")

MYSQL_HOST = os.environ.get("MYSQL_HOST", "localhost")
MYSQL_PORT = int(os.environ.get("MYSQL_PORT", "3306"))
MYSQL_USER = os.environ.get("MYSQL_USER", "root")
MYSQL_PASSWORD = os.environ.get("MYSQL_PASSWORD", "")  # XAMPP default: root tanpa password
MYSQL_DB = os.environ.get("MYSQL_DB", "cetakin")

pool: Optional[aiomysql.Pool] = None


async def init_db() -> None:
    """Buat database + tabel jika belum ada, lalu buka pool koneksi."""
    global pool
    conn = await aiomysql.connect(
        host=MYSQL_HOST, port=MYSQL_PORT, user=MYSQL_USER, password=MYSQL_PASSWORD, charset="utf8mb4"
    )
    async with conn.cursor() as cur:
        await cur.execute(
            f"CREATE DATABASE IF NOT EXISTS `{MYSQL_DB}` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci"
        )
    conn.close()

    pool = await aiomysql.create_pool(
        host=MYSQL_HOST,
        port=MYSQL_PORT,
        user=MYSQL_USER,
        password=MYSQL_PASSWORD,
        db=MYSQL_DB,
        charset="utf8mb4",
        autocommit=True,
        cursorclass=aiomysql.DictCursor,
        minsize=1,
        maxsize=10,
    )
    for statement in SCHEMA:
        await execute(statement)


async def close_db() -> None:
    if pool is not None:
        pool.close()
        await pool.wait_closed()


async def fetch_one(sql: str, args: Optional[Sequence[Any]] = None) -> Optional[dict]:
    assert pool is not None, "init_db() belum dipanggil"
    async with pool.acquire() as conn:
        async with conn.cursor() as cur:
            await cur.execute(sql, args)
            return await cur.fetchone()


async def fetch_all(sql: str, args: Optional[Sequence[Any]] = None) -> list[dict]:
    assert pool is not None, "init_db() belum dipanggil"
    async with pool.acquire() as conn:
        async with conn.cursor() as cur:
            await cur.execute(sql, args)
            return list(await cur.fetchall())


async def execute(sql: str, args: Optional[Sequence[Any]] = None) -> int:
    assert pool is not None, "init_db() belum dipanggil"
    async with pool.acquire() as conn:
        async with conn.cursor() as cur:
            await cur.execute(sql, args)
            return cur.rowcount
