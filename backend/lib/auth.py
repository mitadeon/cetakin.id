"""Auth helpers: password hashing, JWT session cookies, FastAPI dependencies."""

import os
from datetime import datetime, timedelta, timezone
from pathlib import Path

import jwt
from dotenv import load_dotenv
from fastapi import Depends, HTTPException, Request
from passlib.context import CryptContext

from lib.db import fetch_one

load_dotenv(Path(__file__).parent.parent / ".env")

SESSION_SECRET = os.environ.get("SESSION_SECRET", "cetakin-dev-secret-change-in-prod")
SESSION_COOKIE = "cetakin_session"
TOKEN_TTL_HOURS = 24 * 14  # two weeks

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")


def hash_password(password: str) -> str:
    return pwd_context.hash(password)


def verify_password(password: str, password_hash: str) -> bool:
    try:
        return pwd_context.verify(password, password_hash)
    except Exception:
        return False


def create_token(user_id: str) -> str:
    payload = {
        "sub": user_id,
        "exp": datetime.now(timezone.utc) + timedelta(hours=TOKEN_TTL_HOURS),
    }
    return jwt.encode(payload, SESSION_SECRET, algorithm="HS256")


def set_session_cookie(response, user_id: str) -> None:
    response.set_cookie(
        SESSION_COOKIE,
        create_token(user_id),
        httponly=True,
        samesite="lax",
        max_age=TOKEN_TTL_HOURS * 3600,
        path="/",
    )


def clear_session_cookie(response) -> None:
    response.delete_cookie(SESSION_COOKIE, path="/")


async def get_current_user(request: Request) -> dict:
    token = request.cookies.get(SESSION_COOKIE)
    if not token:
        raise HTTPException(status_code=401, detail="Belum login")
    try:
        payload = jwt.decode(token, SESSION_SECRET, algorithms=["HS256"])
    except jwt.PyJWTError:
        raise HTTPException(status_code=401, detail="Sesi tidak valid, silakan login lagi")
    user = await fetch_one("SELECT * FROM users WHERE id = %s", (payload.get("sub"),))
    if not user:
        raise HTTPException(status_code=401, detail="Pengguna tidak ditemukan")
    return user


async def require_admin(user: dict = Depends(get_current_user)) -> dict:
    if user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Akses admin diperlukan")
    return user
