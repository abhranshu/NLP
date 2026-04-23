"""
routes/auth.py
User registration and login using PostgreSQL (Supabase).
"""

import logging
from datetime import datetime, timedelta
import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from passlib.context import CryptContext
from jose import jwt

from core.database import get_db
from core.config import settings

logger = logging.getLogger(__name__)
router = APIRouter()

# Use pbkdf2_sha256 to avoid bcrypt backend incompatibilities on newer Python.
pwd_context = CryptContext(schemes=["pbkdf2_sha256"], deprecated="auto")


# ── Schemas ───────────────────────────────────────────────────────────────────

class UserRegister(BaseModel):
    email: str
    password: str
    name: str


class UserLogin(BaseModel):
    email: str
    password: str


class Token(BaseModel):
    access_token: str
    token_type: str
    user_id: str


# ── Helpers ───────────────────────────────────────────────────────────────────

def verify_password(plain: str, hashed: str) -> bool:
    return pwd_context.verify(plain, hashed)


def get_password_hash(password: str) -> str:
    return pwd_context.hash(password)


def create_access_token(data: dict, expires_delta: timedelta | None = None) -> str:
    to_encode = data.copy()
    expire = datetime.utcnow() + (expires_delta or timedelta(minutes=15))
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, settings.SECRET_KEY, algorithm=settings.ALGORITHM)


# ── Register ──────────────────────────────────────────────────────────────────

@router.post("/register", response_model=Token, status_code=201)
async def register(user: UserRegister, db=Depends(get_db)):
    # Check if email already exists
    existing = await db.fetchrow(
        "SELECT id FROM users WHERE email = $1", user.email
    )
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")

    hashed_pw = get_password_hash(user.password)
    user_id = str(uuid.uuid4())

    await db.execute(
        """
        INSERT INTO users (id, email, password, name)
        VALUES ($1, $2, $3, $4)
        """,
        user_id, user.email, hashed_pw, user.name,
    )

    token = create_access_token(
        data={"sub": user_id, "email": user.email},
        expires_delta=timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES),
    )
    logger.info(f"[REGISTER] New user: {user.email} (id={user_id})")
    return {"access_token": token, "token_type": "bearer", "user_id": user_id}


# ── Login ─────────────────────────────────────────────────────────────────────

@router.post("/login", response_model=Token)
async def login(user: UserLogin, db=Depends(get_db)):
    row = await db.fetchrow(
        "SELECT id, password FROM users WHERE email = $1", user.email
    )

    if not row or not verify_password(user.password, row["password"]):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )

    user_id = str(row["id"])
    token = create_access_token(
        data={"sub": user_id, "email": user.email},
        expires_delta=timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES),
    )
    logger.info(f"[LOGIN] {user.email} (id={user_id})")
    return {"access_token": token, "token_type": "bearer", "user_id": user_id}
