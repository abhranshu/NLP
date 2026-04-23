"""
main.py
FastAPI entry point for the NLP Grievance System.

Run with:
    uvicorn main:app --reload --host 0.0.0.0 --port 8000

Swagger docs available at:
    http://localhost:8000/docs
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
import logging

from core.database import connect_db, disconnect_db
from core.config import settings
from routes.complaint import router as complaint_router
from routes.status import router as status_router
from routes.auth import router as auth_router

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)s | %(name)s | %(message)s",
)
logger = logging.getLogger(__name__)


# ── Lifespan: runs on startup and shutdown ─────────────────────────────────────
@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Starting up — connecting to database...")
    await connect_db()
    logger.info("Database connected.")
    yield
    logger.info("Shutting down — disconnecting from database...")
    await disconnect_db()


# ── App init ───────────────────────────────────────────────────────────────────
app = FastAPI(
    title="NLP Grievance System API",
    description="Auto department routing and smart form filling using NLP",
    version="1.0.0",
    lifespan=lifespan,
)

# ── CORS ────────────────────────────────────────────────────────────────────────
# Browsers treat http://localhost:* and http://127.0.0.1:* as different origins.
# Live Server often uses 127.0.0.1 — include a regex so preflight OPTIONS succeeds.
app.add_middleware(
    CORSMiddleware,
    # Include "null" origin for local file:// frontend during development.
    allow_origins=[*settings.ALLOWED_ORIGINS, "null"],
    allow_origin_regex=r"^https?://(localhost|127\.0\.0\.1)(:\d+)?$",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Routers ────────────────────────────────────────────────────────────────────
app.include_router(auth_router,      prefix="/api/auth",      tags=["Auth"])
app.include_router(complaint_router, prefix="/api/complaint", tags=["Complaint"])
app.include_router(status_router,    prefix="/api/status",    tags=["Status"])


# ── Health check ───────────────────────────────────────────────────────────────
@app.get("/", tags=["Health"])
async def root():
    return {"status": "ok", "message": "NLP Grievance System is running"}


@app.get("/health", tags=["Health"])
async def health():
    return {"status": "healthy", "version": "1.0.0"}
