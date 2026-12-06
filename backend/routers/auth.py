"""Auth routes — register, login, logout, me. Sesi disimpan di cookie httpOnly."""

import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Response

from lib.auth import (
    clear_session_cookie,
    get_current_user,
    hash_password,
    set_session_cookie,
    verify_password,
)
from lib.db import execute, fetch_one
from lib.dates import aware
from models.models import LoginIn, RegisterIn, UserOut

router = APIRouter(prefix="/auth", tags=["auth"])


def user_out(user: dict) -> UserOut:
    return UserOut(
        id=user["id"],
        name=user["name"],
        email=user["email"],
        phone=user["phone"],
        role=user["role"],
        created_at=aware(user["created_at"]),
    )


@router.post("/register", response_model=UserOut)
async def register(input: RegisterIn, response: Response):
    email = input.email.lower().strip()
    if await fetch_one("SELECT id FROM users WHERE email = %s", (email,)):
        raise HTTPException(status_code=409, detail="Email sudah terdaftar, silakan login")
    user = {
        "id": str(uuid.uuid4()),
        "name": input.name.strip(),
        "email": email,
        "phone": input.phone.strip(),
        "role": "user",
        "created_at": datetime.now(timezone.utc).replace(tzinfo=None),
    }
    await execute(
        "INSERT INTO users (id, name, email, phone, role, password_hash, created_at) "
        "VALUES (%s, %s, %s, %s, %s, %s, %s)",
        (
            user["id"],
            user["name"],
            user["email"],
            user["phone"],
            user["role"],
            hash_password(input.password),
            user["created_at"],
        ),
    )
    set_session_cookie(response, user["id"])
    return user_out(user)


@router.post("/login", response_model=UserOut)
async def login(input: LoginIn, response: Response):
    user = await fetch_one("SELECT * FROM users WHERE email = %s", (input.email.lower().strip(),))
    if not user or not verify_password(input.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Email atau password salah")
    set_session_cookie(response, user["id"])
    return user_out(user)


@router.post("/logout")
async def logout(response: Response):
    clear_session_cookie(response)
    return {"ok": True}


@router.get("/me", response_model=UserOut)
async def me(user: dict = Depends(get_current_user)):
    return user_out(user)
