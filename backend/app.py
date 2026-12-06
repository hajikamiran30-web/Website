"""WebsitePilot inquiry API. Run: uvicorn backend.app:app --host 127.0.0.1 --port 8000."""
from __future__ import annotations

import hmac
import os
import re
import sqlite3
import time
import uuid
from collections import defaultdict, deque
from contextlib import contextmanager
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Literal

from fastapi import Depends, FastAPI, Header, HTTPException, Request, Response
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, ConfigDict, Field, field_validator

DB_PATH = Path(os.getenv("WEBSITEPILOT_DB_PATH", "./data/websitepilot.sqlite3"))
ADMIN_TOKEN = os.getenv("WEBSITEPILOT_ADMIN_TOKEN", "")
ALLOWED_ORIGINS = [x.strip() for x in os.getenv("WEBSITEPILOT_ALLOWED_ORIGINS", "").split(",") if x.strip()]
RETENTION_DAYS = int(os.getenv("WEBSITEPILOT_RETENTION_DAYS", "180"))
PRIVACY_NOTICE_VERSION = os.getenv("WEBSITEPILOT_PRIVACY_NOTICE_VERSION", "draft-1")
MARKETING_TEXT_VERSION = os.getenv("WEBSITEPILOT_MARKETING_TEXT_VERSION", "draft-1")

app = FastAPI(title="WebsitePilot Inquiry API", version="0.1.0", docs_url=None, redoc_url=None, openapi_url=None)
app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=False,
    allow_methods=["GET", "POST", "PATCH", "DELETE"],
    allow_headers=["Authorization", "Content-Type"],
)

# Best-effort per-process limiter. Production multi-worker deployments need
# equivalent enforcement at a trusted reverse proxy/API gateway.
_requests: dict[str, deque[float]] = defaultdict(deque)
_RATE_WINDOW_SECONDS = 900
_RATE_MAX = 5


def utc_now() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


def init_db() -> None:
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    try:
        DB_PATH.parent.chmod(0o700)
    except OSError:
        pass
    with sqlite3.connect(DB_PATH) as con:
        con.execute("""
            CREATE TABLE IF NOT EXISTS inquiries (
                id TEXT PRIMARY KEY, created_at TEXT NOT NULL,
                full_name TEXT NOT NULL, company TEXT NOT NULL DEFAULT '',
                email TEXT NOT NULL, industry TEXT NOT NULL DEFAULT '',
                message TEXT NOT NULL DEFAULT '', privacy_notice_ack_at TEXT NOT NULL,
                privacy_notice_version TEXT NOT NULL,
                marketing_opt_in INTEGER NOT NULL DEFAULT 0,
                marketing_opt_in_at TEXT, marketing_text_version TEXT,
                status TEXT NOT NULL DEFAULT 'Neu'
            )
        """)
        con.execute("CREATE INDEX IF NOT EXISTS idx_inquiries_created ON inquiries(created_at)")
        con.commit()
    try:
        DB_PATH.chmod(0o600)
    except OSError:
        pass


@contextmanager
def db():
    init_db()
    con = sqlite3.connect(DB_PATH, timeout=10)
    con.row_factory = sqlite3.Row
    try:
        yield con
        con.commit()
    finally:
        con.close()


class InquiryIn(BaseModel):
    model_config = ConfigDict(extra="forbid")
    full_name: str = Field(min_length=2, max_length=100)
    company: str = Field(default="", max_length=120)
    email: str = Field(min_length=5, max_length=254)
    industry: str = Field(default="", max_length=60)
    message: str = Field(default="", max_length=3000)
    privacy_notice_ack: bool
    privacy_notice_version: str = Field(min_length=1, max_length=40)
    marketing_opt_in: bool = False
    marketing_text_version: str | None = Field(default=None, max_length=40)
    website: str = Field(default="", max_length=200)  # honeypot

    @field_validator("full_name", "company", "industry", "message")
    @classmethod
    def trim_text(cls, value: str) -> str:
        return value.strip()

    @field_validator("email")
    @classmethod
    def validate_email(cls, value: str) -> str:
        value = value.strip().lower()
        if not re.fullmatch(r"[^\s@]+@[^\s@]+\.[^\s@]{2,}", value):
            raise ValueError("Bitte eine gültige E-Mail-Adresse eingeben.")
        return value

    @field_validator("privacy_notice_ack")
    @classmethod
    def require_notice_ack(cls, value: bool) -> bool:
        if value is not True:
            raise ValueError("Bitte die Datenschutzhinweise zur Kenntnis nehmen.")
        return value

    @field_validator("marketing_text_version")
    @classmethod
    def require_marketing_version(cls, value, info):
        if info.data.get("marketing_opt_in") and not value:
            raise ValueError("Für eine Werbeeinwilligung ist eine Textversion erforderlich.")
        return value


class StatusUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")
    status: Literal["Neu", "In Bearbeitung", "Angebot erstellt", "Gewonnen", "Verloren"]


def require_admin(authorization: str | None = Header(default=None)) -> None:
    if not ADMIN_TOKEN:
        raise HTTPException(status_code=503, detail="Admin-Zugang ist nicht konfiguriert.")
    scheme, _, supplied = (authorization or "").partition(" ")
    if scheme.lower() != "bearer" or not supplied or not hmac.compare_digest(supplied, ADMIN_TOKEN):
        raise HTTPException(status_code=401, detail="Nicht autorisiert.")


@app.middleware("http")
async def security_and_size_headers(request: Request, call_next):
    length = request.headers.get("content-length")
    if length and length.isdigit() and int(length) > 16_384:
        return Response(status_code=413, content="Anfrage zu groß.")
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["Referrer-Policy"] = "no-referrer"
    response.headers["Cache-Control"] = "no-store"
    response.headers["Content-Security-Policy"] = "default-src 'none'; frame-ancestors 'none'"
    response.headers["X-Frame-Options"] = "DENY"
    return response


@app.on_event("startup")
def startup():
    init_db()


@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/api/inquiries", status_code=201)
def create_inquiry(payload: InquiryIn, request: Request):
    client_ip = request.client.host if request.client else "unknown"
    now = time.monotonic()
    bucket = _requests[client_ip]
    while bucket and now - bucket[0] > _RATE_WINDOW_SECONDS:
        bucket.popleft()
    if len(bucket) >= _RATE_MAX:
        raise HTTPException(status_code=429, detail="Zu viele Anfragen. Bitte später erneut versuchen.")
    bucket.append(now)

    # Bots hitting the hidden field receive a generic response; no data is stored.
    if payload.website:
        return {"id": str(uuid.uuid4()), "received": True}
    if payload.privacy_notice_version != PRIVACY_NOTICE_VERSION:
        raise HTTPException(status_code=400, detail="Die Datenschutzhinweise sind nicht aktuell. Bitte Seite neu laden.")
    if payload.marketing_opt_in and payload.marketing_text_version != MARKETING_TEXT_VERSION:
        raise HTTPException(status_code=400, detail="Die Einwilligungsversion ist nicht aktuell. Bitte Seite neu laden.")

    inquiry_id = str(uuid.uuid4())
    now_iso = utc_now()
    with db() as con:
        con.execute(
            """INSERT INTO inquiries
            (id, created_at, full_name, company, email, industry, message,
             privacy_notice_ack_at, privacy_notice_version, marketing_opt_in,
             marketing_opt_in_at, marketing_text_version)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
            (inquiry_id, now_iso, payload.full_name, payload.company, payload.email,
             payload.industry, payload.message, now_iso, payload.privacy_notice_version,
             int(payload.marketing_opt_in), now_iso if payload.marketing_opt_in else None,
             payload.marketing_text_version if payload.marketing_opt_in else None),
        )
    return {"id": inquiry_id, "received": True}


@app.get("/api/admin/inquiries", dependencies=[Depends(require_admin)])
def list_inquiries(limit: int = 50, offset: int = 0):
    if not 1 <= limit <= 100 or offset < 0:
        raise HTTPException(status_code=400, detail="Ungültige Seitengröße.")
    with db() as con:
        rows = con.execute(
            "SELECT * FROM inquiries ORDER BY created_at DESC LIMIT ? OFFSET ?", (limit, offset)
        ).fetchall()
    return {"items": [dict(row) for row in rows], "limit": limit, "offset": offset}


@app.patch("/api/admin/inquiries/{inquiry_id}", dependencies=[Depends(require_admin)])
def update_inquiry_status(inquiry_id: str, payload: StatusUpdate):
    with db() as con:
        cur = con.execute("UPDATE inquiries SET status=? WHERE id=?", (payload.status, inquiry_id))
        if cur.rowcount == 0:
            raise HTTPException(status_code=404, detail="Anfrage nicht gefunden.")
    return {"updated": True}


@app.delete("/api/admin/inquiries/{inquiry_id}", dependencies=[Depends(require_admin)])
def delete_inquiry(inquiry_id: str):
    with db() as con:
        cur = con.execute("DELETE FROM inquiries WHERE id=?", (inquiry_id,))
        if cur.rowcount == 0:
            raise HTTPException(status_code=404, detail="Anfrage nicht gefunden.")
    return {"deleted": True}


@app.post("/api/admin/retention/purge", dependencies=[Depends(require_admin)])
def purge_expired_inquiries():
    cutoff = (datetime.now(timezone.utc) - timedelta(days=RETENTION_DAYS)).isoformat(timespec="seconds")
    with db() as con:
        cur = con.execute("DELETE FROM inquiries WHERE created_at < ?", (cutoff,))
    return {"deleted_count": cur.rowcount, "retention_days": RETENTION_DAYS}
