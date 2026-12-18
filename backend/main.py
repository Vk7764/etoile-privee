import os
import json
import uuid
import hmac
import hashlib
import sqlite3
import contextlib
try:
    import psycopg2
    import psycopg2.extras
except ImportError:
    psycopg2 = None
import urllib.request
import urllib.error
from datetime import datetime, timezone
from typing import Optional

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, HTMLResponse
from pydantic import BaseModel, Field

load_dotenv()

PAYMENT_GATEWAY = "cashfree"

# Cashfree Config (PG v3)
CASHFREE_APP_ID = os.getenv("CASHFREE_APP_ID", "").strip()
CASHFREE_SECRET_KEY = os.getenv("CASHFREE_SECRET_KEY", "").strip()
CASHFREE_ENV = os.getenv("CASHFREE_ENV", "PROD").strip().upper()  # SANDBOX or PROD

# Currency & Conversion Config
PAYMENT_CURRENCY = os.getenv("CASHFREE_CURRENCY", os.getenv("RAZORPAY_CURRENCY", "INR")).strip().upper()
USD_TO_INR_RATE = float(os.getenv("USD_TO_INR_RATE", "85"))
FRONTEND_URL = os.getenv("FRONTEND_URL", "https://etoile-privee.vercel.app").strip()

DATABASE_URL = os.getenv("DATABASE_URL", "").strip()
if DATABASE_URL.startswith("postgres://"):
    DATABASE_URL = DATABASE_URL.replace("postgres://", "postgresql://", 1)
USE_POSTGRES = bool(DATABASE_URL)
if os.getenv("RENDER") and not USE_POSTGRES:
    raise RuntimeError("DATABASE_URL is missing on Render. Refusing to use ephemeral SQLite.")

if os.name != "nt" and os.path.isdir("/tmp"):
    DB_PATH = "/tmp/etoile_vault.db"
else:
    DB_PATH = os.path.join(os.path.dirname(__file__), "etoile_vault.db")

app = FastAPI(title="Étoile Privée Secure Vault")

ALLOWED_ORIGINS = [
    "https://www.etoileprivee.in",
    "https://etoileprivee.in",
    FRONTEND_URL,
    "https://etoile-privee.vercel.app",
    "http://localhost:5173",
    "http://127.0.0.1:5173",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    origin = request.headers.get("origin", "https://etoile-privee.vercel.app")
    allow_origin = origin if origin in ALLOWED_ORIGINS else "https://etoile-privee.vercel.app"
    return JSONResponse(
        status_code=500,
        content={"detail": "Vault server error. Check Render logs."},
        headers={
            "Access-Control-Allow-Origin": allow_origin,
            "Access-Control-Allow-Credentials": "true",
        },
    )


@contextlib.contextmanager
def db_session():
    if USE_POSTGRES:
        if psycopg2 is None:
            raise RuntimeError("psycopg2-binary is not installed.")
        conn = psycopg2.connect(DATABASE_URL, connect_timeout=15, keepalives=1, keepalives_idle=30)
        try:
            yield conn
            conn.commit()
        except Exception:
            conn.rollback()
            raise
        finally:
            conn.close()
    else:
        conn = sqlite3.connect(DB_PATH, timeout=30.0, check_same_thread=False)
        conn.row_factory = sqlite3.Row
        conn.execute("PRAGMA busy_timeout = 30000")
        try:
            yield conn
            conn.commit()
        except Exception:
            conn.rollback()
            raise
        finally:
            conn.close()


def db_execute(conn, sql: str, params=()):
    if USE_POSTGRES:
        pg_sql = sql.replace("?", "%s")
        with conn.cursor(cursor_factory=psycopg2.extras.RealDictCursor) as cur:
            cur.execute(pg_sql, params)
            return None
    return conn.execute(sql, params)


def db_fetchone(conn, sql: str, params=()):
    if USE_POSTGRES:
        pg_sql = sql.replace("?", "%s")
        with conn.cursor(cursor_factory=psycopg2.extras.RealDictCursor) as cur:
            cur.execute(pg_sql, params)
            return cur.fetchone()
    return conn.execute(sql, params).fetchone()


CREATE_TRIBUTES_SQL = """
CREATE TABLE IF NOT EXISTS tributes (
    token TEXT PRIMARY KEY,
    serial_id TEXT UNIQUE NOT NULL,
    recipient_name TEXT NOT NULL,
    sender_name TEXT NOT NULL,
    relationship TEXT NOT NULL,
    nickname TEXT,
    dedication_date TEXT DEFAULT 'December 25, 2026',
    star_alignment TEXT DEFAULT 'Lyra • Vega Zenith',
    symphony_id TEXT DEFAULT 'celesta',
    memory_note TEXT DEFAULT '',
    message TEXT NOT NULL,
    amount_usd INTEGER NOT NULL,
    amount_subunits INTEGER NOT NULL DEFAULT 0,
    currency TEXT NOT NULL DEFAULT 'INR',
    show_amount INTEGER NOT NULL DEFAULT 1,
    gateway TEXT NOT NULL DEFAULT 'razorpay',
    razorpay_order_id TEXT NOT NULL DEFAULT '',
    razorpay_payment_id TEXT,
    status TEXT NOT NULL DEFAULT 'PENDING',
    created_at TEXT NOT NULL,
    verified_at TEXT
)
"""


REPLIES_TABLE_SQL = """
CREATE TABLE IF NOT EXISTS tribute_replies (
    token TEXT PRIMARY KEY,
    choice TEXT NOT NULL,
    created_at TEXT NOT NULL
)
"""

# Server par canonical (English) label store hote hain, taaki frontend ki language se fark na pade
REPLY_OPTIONS = {
    "Crush (Bold Confession)": ["Yes", "Not yet"],
    "Family / Parents": ["Send a thank-you", "Maybe later"],
    "Ride-or-Die Best Friend": ["Hug", "Roast me"],
}


def init_db():
    if USE_POSTGRES:
        with db_session() as conn:
            db_execute(conn, CREATE_TRIBUTES_SQL)
            db_execute(conn, "ALTER TABLE tributes ADD COLUMN IF NOT EXISTS owner_hash TEXT")
            db_execute(conn, "CREATE INDEX IF NOT EXISTS idx_tributes_owner_hash ON tributes(owner_hash)")
            db_execute(conn, "ALTER TABLE tributes ADD COLUMN IF NOT EXISTS occasion TEXT NOT NULL DEFAULT 'christmas'")
            db_execute(conn, "ALTER TABLE tributes ADD COLUMN IF NOT EXISTS locale TEXT NOT NULL DEFAULT 'en'")
            db_execute(conn, "ALTER TABLE tributes ADD COLUMN IF NOT EXISTS unlock_at TEXT")
            db_execute(conn, "ALTER TABLE tributes ADD COLUMN IF NOT EXISTS photo_url TEXT")
            db_execute(conn, "ALTER TABLE tributes ADD COLUMN IF NOT EXISTS audio_url TEXT")
            db_execute(conn, REPLIES_TABLE_SQL)
        return

    with db_session() as conn:
        conn.execute("PRAGMA journal_mode = WAL")
        conn.execute(CREATE_TRIBUTES_SQL)

        cols_info = conn.execute("PRAGMA table_info(tributes)").fetchall()
        expected_cols = {
            "token",
            "serial_id",
            "recipient_name",
            "sender_name",
            "relationship",
            "nickname",
            "dedication_date",
            "star_alignment",
            "symphony_id",
            "memory_note",
            "message",
            "amount_usd",
            "amount_subunits",
            "currency",
            "show_amount",
            "gateway",
            "razorpay_order_id",
            "razorpay_payment_id",
            "status",
            "created_at",
            "verified_at",
        }

        # Detect any old NOT NULL columns (like charged_currency) and rebuild cleanly
        has_legacy_not_null = any(
            (row["name"] not in expected_cols and row["notnull"] == 1 and row["dflt_value"] is None)
            for row in cols_info
        )

        if has_legacy_not_null:
            conn.execute("DROP TABLE IF EXISTS tributes_legacy")
            conn.execute("ALTER TABLE tributes RENAME TO tributes_legacy")
            conn.execute(CREATE_TRIBUTES_SQL)
            common_cols = [row["name"] for row in cols_info if row["name"] in expected_cols]
            if common_cols:
                cols_csv = ", ".join(common_cols)
                conn.execute(
                    f"INSERT INTO tributes ({cols_csv}) SELECT {cols_csv} FROM tributes_legacy"
                )
            conn.execute("DROP TABLE tributes_legacy")
            cols_info = conn.execute("PRAGMA table_info(tributes)").fetchall()

        existing_cols = {row["name"] for row in cols_info}
        migrations = [
            ("dedication_date", "TEXT DEFAULT 'December 25, 2026'"),
            ("star_alignment", "TEXT DEFAULT 'Lyra • Vega Zenith'"),
            ("symphony_id", "TEXT DEFAULT 'celesta'"),
            ("memory_note", "TEXT DEFAULT ''"),
            ("amount_subunits", "INTEGER NOT NULL DEFAULT 0"),
            ("currency", "TEXT NOT NULL DEFAULT 'INR'"),
            ("show_amount", "INTEGER NOT NULL DEFAULT 1"),
            ("gateway", "TEXT NOT NULL DEFAULT 'razorpay'"),
            ("razorpay_order_id", "TEXT NOT NULL DEFAULT ''"),
            ("razorpay_payment_id", "TEXT"),
            ("verified_at", "TEXT"),
            ("owner_hash", "TEXT"),
            ("occasion", "TEXT NOT NULL DEFAULT 'christmas'"),
            ("locale", "TEXT NOT NULL DEFAULT 'en'"),
            ("unlock_at", "TEXT"),
            ("photo_url", "TEXT"),
            ("audio_url", "TEXT"),
        ]
        conn.execute(REPLIES_TABLE_SQL)
        for col_name, col_def in migrations:
            if col_name not in existing_cols:
                conn.execute(f"ALTER TABLE tributes ADD COLUMN {col_name} {col_def}")


import time as _time

for _attempt in range(4):
    try:
        init_db()
        break
    except Exception as _exc:
        print(f"[init_db] attempt {_attempt + 1} failed: {_exc}", flush=True)
        if _attempt == 3:
            raise
        _time.sleep(3)


class CreateOrderRequest(BaseModel):
    recipient_name: str = Field(..., min_length=1, max_length=120)
    sender_name: str = Field(..., min_length=1, max_length=120)
    relationship: str = Field(..., min_length=1, max_length=80)
    nickname: Optional[str] = Field(default="", max_length=120)
    dedication_date: Optional[str] = Field(default="December 25, 2026", max_length=80)
    star_alignment: Optional[str] = Field(default="Lyra • Vega Zenith", max_length=100)
    symphony_id: Optional[str] = Field(default="celesta", max_length=40)
    memory_note: Optional[str] = Field(default="", max_length=300)
    message: str = Field(..., min_length=5, max_length=2500)
    amount_usd: int = Field(..., ge=1000, le=5500)
    show_amount: bool = True
    is_live_test: bool = False
    owner_key: Optional[str] = Field(default="", max_length=120)
    occasion: Optional[str] = Field(default="christmas", max_length=40)
    locale: Optional[str] = Field(default="en", max_length=12)
    unlock_at: Optional[str] = Field(default="", max_length=10)


def _ist_today() -> str:
    from datetime import timedelta
    return datetime.now(timezone(timedelta(hours=5, minutes=30))).date().isoformat()


def _clean_unlock(value: Optional[str]) -> Optional[str]:
    v = (value or "").strip()
    if not v:
        return None
    try:
        datetime.strptime(v, "%Y-%m-%d")
    except ValueError:
        raise HTTPException(status_code=400, detail="Unlock date must be YYYY-MM-DD.")
    if v < _ist_today():
        raise HTTPException(status_code=400, detail="Unlock date cannot be in the past.")
    return v


ALLOWED_LOCALES = {"en", "hi", "hi-Latn", "es", "fr"}


def _clean_locale(value: Optional[str]) -> str:
    v = (value or "en").strip()
    return v if v in ALLOWED_LOCALES else "en"


ALLOWED_OCCASIONS = {
    "christmas", "birthday", "anniversary", "diwali", "eid",
    "new_year", "sorry", "miss_you", "thank_you",
}


def _clean_occasion(value: Optional[str]) -> str:
    v = (value or "christmas").strip().lower()
    return v if v in ALLOWED_OCCASIONS else "christmas"


class VerifyPaymentRequest(BaseModel):
    token: str
    gateway: Optional[str] = "cashfree"
    cashfree_order_id: Optional[str] = ""


def cashfree_api_request(method: str, path: str, payload: Optional[dict] = None) -> dict:
    base_url = (
        "https://api.cashfree.com/pg"
        if CASHFREE_ENV == "PROD"
        else "https://sandbox.cashfree.com/pg"
    )
    url = f"{base_url}{path}"
    data_bytes = json.dumps(payload).encode("utf-8") if payload is not None else None
    req = urllib.request.Request(
        url,
        data=data_bytes,
        method=method,
        headers={
            "x-client-id": CASHFREE_APP_ID,
            "x-client-secret": CASHFREE_SECRET_KEY,
            "x-api-version": "2023-08-01",
            "Content-Type": "application/json",
            "Accept": "application/json",
        },
    )
    try:
        with urllib.request.urlopen(req, timeout=20) as resp:
            return json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as e:
        err_body = e.read().decode("utf-8", errors="ignore")
        raise HTTPException(status_code=400, detail=f"Cashfree API error: {err_body or str(e)}")
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Cashfree connection failed: {str(e)}")


def is_local_request(request: Request) -> bool:
    client_host = request.client.host if request.client else ""
    origin = request.headers.get("origin", "")
    host_header = request.headers.get("host", "")
    local_tokens = ("127.0.0.1", "localhost", "::1")
    return (
        client_host in local_tokens
        or any(tok in origin for tok in local_tokens)
        or any(tok in host_header for tok in local_tokens)
    )


@app.get("/")
def health_check():
    return {
        "status": "online",
        "service": "Étoile Privée Secure Vault",
        "gateway": PAYMENT_GATEWAY,
        "storage": "postgres" if USE_POSTGRES else "sqlite-ephemeral",
    }


@app.get("/api/health/db")
def db_health_check():
    try:
        with db_session() as conn:
            row = db_fetchone(conn, "SELECT COUNT(*) AS n FROM tributes")
            count = row["n"] if USE_POSTGRES else row[0]
        return {
            "ok": True,
            "storage": "postgres" if USE_POSTGRES else "sqlite-ephemeral",
            "tribute_rows": count,
        }
    except Exception as exc:
        return JSONResponse(status_code=503, content={"ok": False, "error": str(exc)[:300]})


@app.get("/api/config")
def get_gateway_config():
    return {
        "gateway": "cashfree",
        "currency": PAYMENT_CURRENCY,
        "usd_to_inr_rate": USD_TO_INR_RATE,
        "cashfree_env": "production" if CASHFREE_ENV == "PROD" else "sandbox",
    }


@app.post("/api/tributes/create-order")
def create_tribute_order(payload: CreateOrderRequest):
    _clean_unlock(payload.unlock_at)

    if not payload.is_live_test and payload.amount_usd < 1000:
        raise HTTPException(status_code=400, detail="Minimum monument commission is $1,000 USD.")

    if not CASHFREE_APP_ID or not CASHFREE_SECRET_KEY:
        raise HTTPException(
            status_code=500,
            detail="Cashfree credentials are not configured on server.",
        )

    if payload.is_live_test:
        currency = "INR"
        amount_subunits = 100  # Rs 1.00 live gateway verification test
    else:
        currency = PAYMENT_CURRENCY
        if currency == "INR":
            amount_subunits = int(round(payload.amount_usd * USD_TO_INR_RATE * 100))
        else:
            amount_subunits = int(payload.amount_usd * 100)

    token = uuid.uuid4().hex
    serial_id = f"EP-TEST-{uuid.uuid4().hex[:4].upper()}" if payload.is_live_test else f"EP-{uuid.uuid4().hex[:6].upper()}"
    active_gateway = "cashfree"

    cf_order_id = f"CF_{serial_id.replace('-', '_')}_{uuid.uuid4().hex[:4].upper()}"
    order_amount = round(amount_subunits / 100.0, 2)
    cf_resp = cashfree_api_request(
        "POST",
        "/orders",
        {
            "order_id": cf_order_id,
            "order_amount": order_amount,
            "order_currency": currency,
            "customer_details": {
                "customer_id": f"cust_{token[:12]}",
                "customer_name": payload.sender_name[:60],
                "customer_email": "patron@etoile-privee.app",
                "customer_phone": "9999999999",
            },
            "order_meta": {
                "return_url": f"{FRONTEND_URL}/?tribute={token}&cf_order_id={{order_id}}",
            },
            "order_note": (
                f"Etoile Privee Rs 1 Live Test {serial_id}"
                if payload.is_live_test
                else f"Etoile Privee Monument {serial_id} for {payload.recipient_name[:40]}"
            ),
        },
    )
    payment_session_id = cf_resp.get("payment_session_id")
    if not payment_session_id:
        raise HTTPException(status_code=400, detail="Cashfree did not return a payment_session_id.")

    gateway_order_id = cf_order_id
    response_data = {
        "gateway": "cashfree",
        "cashfree_env": "production" if CASHFREE_ENV == "PROD" else "sandbox",
        "payment_session_id": payment_session_id,
        "order_id": cf_order_id,
        "amount_subunits": amount_subunits,
        "currency": currency,
        "token": token,
        "serial_id": serial_id,
        "is_live_test": payload.is_live_test,
    }

    try:
        with db_session() as conn:
            db_execute(
                conn,
                """
                INSERT INTO tributes (
                    token, serial_id, recipient_name, sender_name, relationship,
                    nickname, dedication_date, star_alignment, symphony_id,
                    memory_note, message, amount_usd, amount_subunits,
                    currency, show_amount, gateway, razorpay_order_id, status, created_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'PENDING', ?)
                """,
                (
                    token,
                    serial_id,
                    payload.recipient_name,
                    payload.sender_name,
                    payload.relationship,
                    payload.nickname or "",
                    payload.dedication_date or "December 25, 2026",
                    payload.star_alignment or "Lyra • Vega Zenith",
                    payload.symphony_id or "celesta",
                    payload.memory_note or "",
                    payload.message,
                    payload.amount_usd,
                    amount_subunits,
                    currency,
                    1 if payload.show_amount else 0,
                    active_gateway,
                    gateway_order_id,
                    datetime.now(timezone.utc).isoformat(),
                ),
            )
        with db_session() as conn:
            db_execute(
                conn,
                "UPDATE tributes SET occasion = ? WHERE token = ?",
                (_clean_occasion(payload.occasion), token),
            )
        with db_session() as conn:
            db_execute(
                conn,
                "UPDATE tributes SET locale = ? WHERE token = ?",
                (_clean_locale(payload.locale), token),
            )
        with db_session() as conn:
            db_execute(
                conn,
                "UPDATE tributes SET unlock_at = ? WHERE token = ?",
                (_clean_unlock(payload.unlock_at), token),
            )
        if payload.owner_key and len(payload.owner_key) >= 16:
            with db_session() as conn:
                db_execute(
                    conn,
                    "UPDATE tributes SET owner_hash = ? WHERE token = ?",
                    (hashlib.sha256(payload.owner_key.encode()).hexdigest(), token),
                )
    except Exception as db_exc:
        raise HTTPException(status_code=500, detail=f"Vault storage error: {str(db_exc)}")

    return response_data


@app.post("/api/tributes/verify-payment")
def verify_tribute_payment(payload: VerifyPaymentRequest):
    with db_session() as conn:
        row = db_fetchone(conn, "SELECT * FROM tributes WHERE token = ?", (payload.token,))
        if not row:
            raise HTTPException(status_code=404, detail="Tribute record not found.")

        cf_order_id = payload.cashfree_order_id or row["razorpay_order_id"]
        if row["razorpay_order_id"] != cf_order_id:
            raise HTTPException(status_code=400, detail="Cashfree Order ID mismatch.")

        if row["status"] == "VERIFIED":
            return {
                "verified": True,
                "token": payload.token,
                "serial_id": row["serial_id"],
                "is_live_test": (row["amount_subunits"] == 100 and row["currency"] == "INR"),
            }

        cf_order = cashfree_api_request("GET", f"/orders/{cf_order_id}")
        if cf_order.get("order_status") != "PAID":
            raise HTTPException(
                status_code=400,
                detail=f"Cashfree order status is '{cf_order.get('order_status')}', not PAID.",
            )
        payment_ref = str(cf_order.get("cf_order_id") or cf_order_id)
        is_live_test = (row["amount_subunits"] == 100 and row["currency"] == "INR")

        now_iso = datetime.now(timezone.utc).isoformat()
        db_execute(
            conn,
            """
            UPDATE tributes
            SET status = 'VERIFIED', razorpay_payment_id = ?, verified_at = ?
            WHERE token = ?
            """,
            (payment_ref, now_iso, payload.token),
        )
        serial_id = row["serial_id"]

    return {
        "verified": True,
        "token": payload.token,
        "serial_id": serial_id,
        "is_live_test": is_live_test,
    }


@app.post("/api/tributes/dev-simulate-order")
def simulate_localhost_order(payload: CreateOrderRequest, request: Request):
    if not is_local_request(request):
        raise HTTPException(
            status_code=403,
            detail="Localhost test simulator is strictly disabled in production.",
        )

    currency = PAYMENT_CURRENCY
    amount_subunits = (
        int(round(payload.amount_usd * USD_TO_INR_RATE * 100))
        if currency == "INR"
        else int(payload.amount_usd * 100)
    )

    token = uuid.uuid4().hex
    serial_id = f"EP-SIM-{uuid.uuid4().hex[:4].upper()}"
    now_iso = datetime.now(timezone.utc).isoformat()

    with db_session() as conn:
        db_execute(
            conn,
            """
            INSERT INTO tributes (
                token, serial_id, recipient_name, sender_name, relationship,
                nickname, dedication_date, star_alignment, symphony_id,
                memory_note, message, amount_usd, amount_subunits,
                currency, show_amount, gateway, razorpay_order_id, razorpay_payment_id,
                status, created_at, verified_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'localhost_sim', ?, ?, 'VERIFIED', ?, ?)
            """,
            (
                token,
                serial_id,
                payload.recipient_name,
                payload.sender_name,
                payload.relationship,
                payload.nickname or "",
                payload.dedication_date or "December 25, 2026",
                payload.star_alignment or "Lyra • Vega Zenith",
                payload.symphony_id or "celesta",
                payload.memory_note or "",
                payload.message,
                payload.amount_usd,
                amount_subunits,
                currency,
                1 if payload.show_amount else 0,
                f"sim_order_{token[:12]}",
                f"sim_pay_{token[:12]}",
                now_iso,
                now_iso,
            ),
        )

    return {
        "verified": True,
        "token": token,
        "serial_id": serial_id,
    }


@app.get("/api/tributes/{token}")
def get_verified_tribute(token: str):
    with db_session() as conn:
        row = db_fetchone(conn, "SELECT * FROM tributes WHERE token = ?", (token,))

    if not row:
        raise HTTPException(status_code=404, detail="Tribute link does not exist.")

    if row["status"] != "VERIFIED":
        raise HTTPException(status_code=403, detail="This tribute has not been settled yet.")

    unlock = row["unlock_at"] or ""
    if unlock and _ist_today() < unlock:
        # Message aur personal fields is response mein nahi jaate
        return {
            "verified": True,
            "locked": True,
            "unlock_at": unlock,
            "token": row["token"],
            "serial_id": row["serial_id"],
            "recipient_name": row["recipient_name"],
            "sender_name": row["sender_name"],
            "relationship": row["relationship"],
            "occasion": row["occasion"] or "christmas",
            "locale": row["locale"] or "en",
            "amount_usd": row["amount_usd"],
            "show_amount": False,
            "is_live_test": (row["amount_subunits"] == 100 and row["currency"] == "INR"),
            "message": None,
            "nickname": "",
            "memory_note": "",
            "dedication_date": "",
            "star_alignment": "",
            "symphony_id": row["symphony_id"] or "celesta",
        }

    return {
        "verified": True,
        "token": row["token"],
        "serial_id": row["serial_id"],
        "recipient_name": row["recipient_name"],
        "sender_name": row["sender_name"],
        "relationship": row["relationship"],
        "nickname": row["nickname"],
        "dedication_date": row["dedication_date"] or "December 25, 2026",
        "star_alignment": row["star_alignment"] or "Lyra • Vega Zenith",
        "symphony_id": row["symphony_id"] or "celesta",
        "memory_note": row["memory_note"],
        "photo_url": row["photo_url"] or None,
        "audio_url": row["audio_url"] or None,
        "reply": _get_reply(row["token"]),
        "message": row["message"],
        "amount_usd": row["amount_usd"],
        "show_amount": bool(row["show_amount"]),
        "occasion": row["occasion"] or "christmas",
        "locale": row["locale"] or "en",
        "is_live_test": (row["amount_subunits"] == 100 and row["currency"] == "INR"),
    }


def _get_reply(token: str):
    with db_session() as conn:
        row = db_fetchone(conn, "SELECT choice FROM tribute_replies WHERE token = ?", (token,))
    return row["choice"] if row else None


class ReplyRequest(BaseModel):
    choice_index: int = Field(..., ge=0, le=1)


@app.post("/api/tributes/{token}/reply")
def submit_reply(token: str, payload: ReplyRequest):
    with db_session() as conn:
        row = db_fetchone(conn, "SELECT status, relationship, unlock_at FROM tributes WHERE token = ?", (token,))
        if not row or row["status"] != "VERIFIED":
            raise HTTPException(status_code=404, detail="Tribute not found.")
        options = REPLY_OPTIONS.get(row["relationship"])
        if not options:
            raise HTTPException(status_code=400, detail="This tribute does not accept replies.")
        unlock = row["unlock_at"] or ""
        if unlock and _ist_today() < unlock:
            raise HTTPException(status_code=403, detail="This tribute is still sealed.")
        existing = db_fetchone(conn, "SELECT choice FROM tribute_replies WHERE token = ?", (token,))
        if existing:
            raise HTTPException(status_code=409, detail="A reply was already saved.")
        choice = options[payload.choice_index]
        db_execute(
            conn,
            "INSERT INTO tribute_replies (token, choice, created_at) VALUES (?, ?, ?)",
            (token, choice, datetime.now(timezone.utc).isoformat()),
        )
    return {"ok": True, "choice": choice}


class ClaimRequest(BaseModel):
    key: str = Field(..., min_length=16, max_length=120)
    tokens: list[str] = Field(default_factory=list, max_length=50)


def _owner_hash(key: str) -> str:
    return hashlib.sha256(key.encode()).hexdigest()


@app.post("/api/vault/claim")
def claim_tributes(payload: ClaimRequest):
    # Sirf wahi cards claim honge jinka owner abhi tak set nahi hai aur jo VERIFIED hain
    owner = _owner_hash(payload.key)
    with db_session() as conn:
        for tok in payload.tokens:
            db_execute(
                conn,
                "UPDATE tributes SET owner_hash = ? WHERE token = ? AND owner_hash IS NULL AND status = 'VERIFIED'",
                (owner, tok),
            )
    return {"ok": True}


@app.get("/api/vault")
def list_owner_tributes(key: str):
    if len(key) < 16 or len(key) > 120:
        raise HTTPException(status_code=400, detail="Invalid vault key.")
    owner = _owner_hash(key)
    sql = (
        "SELECT token, serial_id, recipient_name, sender_name, relationship, nickname, "
        "dedication_date, star_alignment, symphony_id, memory_note, message, "
        "amount_usd, amount_subunits, currency, show_amount, verified_at, occasion, photo_url, audio_url, unlock_at "
        "FROM tributes WHERE owner_hash = ? AND status = 'VERIFIED' "
        "ORDER BY verified_at DESC LIMIT 50"
    )
    with db_session() as conn:
        if USE_POSTGRES:
            with conn.cursor(cursor_factory=psycopg2.extras.RealDictCursor) as cur:
                cur.execute(sql.replace("?", "%s"), (owner,))
                rows = cur.fetchall()
        else:
            rows = conn.execute(sql, (owner,)).fetchall()

    items = []
    for r in rows:
        d = dict(r)
        d["show_amount"] = bool(d["show_amount"])
        d["is_live_test"] = d["amount_subunits"] == 100 and d["currency"] == "INR"
        d.pop("amount_subunits", None)
        d.pop("currency", None)
        items.append(d)
    if items:
        with db_session() as conn:
            for it in items:
                r = db_fetchone(conn, "SELECT choice, created_at FROM tribute_replies WHERE token = ?", (it["token"],))
                it["reply"] = r["choice"] if r else None
                it["reply_at"] = r["created_at"] if r else None
    return {"items": items}


OCCASION_GREETINGS_I18N = {
    "hi-Latn": {
        "christmas": "Merry Christmas", "birthday": "Happy Birthday",
        "anniversary": "Happy Anniversary", "diwali": "Happy Diwali",
        "eid": "Eid Mubarak", "new_year": "Happy New Year",
        "sorry": "Sorry, sach mein", "miss_you": "Miss You", "thank_you": "Shukriya",
    },
    "hi": {
        "christmas": "क्रिसमस मुबारक", "birthday": "जन्मदिन मुबारक",
        "anniversary": "सालगिरह मुबारक", "diwali": "दीवाली मुबारक",
        "eid": "ईद मुबारक", "new_year": "नए साल की शुभकामनाएँ",
        "sorry": "सच्चे दिल से माफ़ी", "miss_you": "तुम्हारी याद आ रही है", "thank_you": "शुक्रिया",
    },
    "es": {
        "christmas": "Feliz Navidad", "birthday": "Feliz cumpleaños",
        "anniversary": "Feliz aniversario", "diwali": "Feliz Diwali",
        "eid": "Feliz Eid", "new_year": "Feliz Año Nuevo",
        "sorry": "Lo siento de verdad", "miss_you": "Te extraño", "thank_you": "Gracias",
    },
    "fr": {
        "christmas": "Joyeux Noël", "birthday": "Joyeux anniversaire",
        "anniversary": "Joyeux anniversaire de mariage", "diwali": "Joyeux Diwali",
        "eid": "Joyeux Aïd", "new_year": "Bonne année",
        "sorry": "Je suis sincèrement désolé", "miss_you": "Tu me manques", "thank_you": "Merci",
    },
}

# {s} ki jagah sender ka naam aata hai
SHARE_FROM = {
    "en": "— from {s}",
    "hi-Latn": "— {s} ki taraf se",
    "hi": "— {s} की ओर से",
    "es": "— de {s}",
    "fr": "— de la part de {s}",
}

SHARE_DESCRIPTIONS = {
    "en": "Break the 24K gold wax seal to unveil your private Étoile Privée tribute.",
    "hi": "अपना निजी Étoile Privée उपहार देखने के लिए 24K सोने की मोहर खोलें।",
    "hi-Latn": "Apna private Étoile Privée tribute dekhne ke liye 24K gold seal kholein.",
    "es": "Rompe el sello de cera dorada de 24K para descubrir tu tributo privado de Étoile Privée.",
    "fr": "Brisez le sceau de cire d’or 24 carats pour découvrir votre hommage privé Étoile Privée.",
}

OCCASION_GREETINGS = {
    "christmas": "Merry Christmas",
    "birthday": "Happy Birthday",
    "anniversary": "Happy Anniversary",
    "diwali": "Happy Diwali",
    "eid": "Eid Mubarak",
    "new_year": "Happy New Year",
    "sorry": "I Am Truly Sorry",
    "miss_you": "I Miss You",
    "thank_you": "Thank You",
}


@app.get("/api/share/{token}", response_class=HTMLResponse)
def share_preview(token: str):
    import html as _html

    with db_session() as conn:
        row = db_fetchone(
            conn,
            "SELECT recipient_name, sender_name, occasion, locale, status FROM tributes WHERE token = ?",
            (token,),
        )

    site = FRONTEND_URL.rstrip("/")
    page_url = f"{site}/?tribute={token}"
    image_url = f"{site}/og-share.png"

    # Sirf VERIFIED cards ka naam preview mein dikhega. Message kabhi nahi.
    if row and row["status"] == "VERIFIED":
        loc = _clean_locale(row["locale"])
        occ = row["occasion"] or "christmas"
        greeting = (
            OCCASION_GREETINGS_I18N.get(loc, {}).get(occ)
            or OCCASION_GREETINGS.get(occ, "A Special Tribute")
        )
        from_tpl = SHARE_FROM.get(loc, SHARE_FROM["en"])
        title = f"{greeting}, {row['recipient_name']} {from_tpl.replace('{s}', row['sender_name'])}"
        description = SHARE_DESCRIPTIONS.get(_clean_locale(row["locale"]), SHARE_DESCRIPTIONS["en"])
    else:
        title = "Étoile Privée — Bespoke Monuments"
        description = "Commission a private, bespoke digital tribute."

    t = _html.escape(title, quote=True)
    d = _html.escape(description, quote=True)
    p = _html.escape(page_url, quote=True)
    i = _html.escape(image_url, quote=True)

    body = f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>{t}</title>
<meta name="description" content="{d}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Étoile Privée">
<meta property="og:title" content="{t}">
<meta property="og:description" content="{d}">
<meta property="og:url" content="{p}">
<meta property="og:image" content="{i}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{t}">
<meta name="twitter:description" content="{d}">
<meta name="twitter:image" content="{i}">
<meta http-equiv="refresh" content="0;url={p}">
</head>
<body></body>
</html>"""

    return HTMLResponse(content=body, headers={"Cache-Control": "public, max-age=300"})


class PhotoSignRequest(BaseModel):
    key: str = Field(..., min_length=16, max_length=120)


class PhotoSaveRequest(BaseModel):
    key: str = Field(..., min_length=16, max_length=120)
    url: str = Field(..., min_length=20, max_length=500)


def _load_owned_verified(token: str, key: str):
    with db_session() as conn:
        row = db_fetchone(conn, "SELECT status, owner_hash FROM tributes WHERE token = ?", (token,))
    if not row or row["status"] != "VERIFIED":
        raise HTTPException(status_code=404, detail="Tribute not found.")
    if row["owner_hash"] != _owner_hash(key):
        raise HTTPException(status_code=403, detail="Only the sender can add a photo.")


@app.post("/api/tributes/{token}/photo-sign")
def photo_sign(token: str, payload: PhotoSignRequest):
    import time
    cloud = os.getenv("CLOUDINARY_CLOUD_NAME", "").strip()
    api_key = os.getenv("CLOUDINARY_API_KEY", "").strip()
    api_secret = os.getenv("CLOUDINARY_API_SECRET", "").strip()
    if not (cloud and api_key and api_secret):
        raise HTTPException(status_code=503, detail="Photo uploads are not configured.")

    _load_owned_verified(token, payload.key)

    moderation = os.getenv("CLOUDINARY_MODERATION", "").strip() or None
    ts = int(time.time())
    params = {"folder": "etoile", "overwrite": "false", "public_id": token, "timestamp": ts}
    if moderation:
        params["moderation"] = moderation

    to_sign = "&".join(f"{k}={params[k]}" for k in sorted(params)) + api_secret
    signature = hashlib.sha1(to_sign.encode("utf-8")).hexdigest()

    return {
        "cloud_name": cloud,
        "api_key": api_key,
        "timestamp": ts,
        "signature": signature,
        "folder": "etoile",
        "public_id": token,
        "moderation": moderation,
    }


@app.post("/api/tributes/{token}/photo")
def photo_save(token: str, payload: PhotoSaveRequest):
    cloud = os.getenv("CLOUDINARY_CLOUD_NAME", "").strip()
    prefix = f"https://res.cloudinary.com/{cloud}/image/upload/"
    if not cloud or not payload.url.startswith(prefix) or f"/etoile/{token}." not in payload.url:
        raise HTTPException(status_code=400, detail="Invalid photo URL.")

    _load_owned_verified(token, payload.key)

    with db_session() as conn:
        db_execute(conn, "UPDATE tributes SET photo_url = ? WHERE token = ?", (payload.url, token))
    return {"ok": True}


@app.post("/api/tributes/{token}/audio-sign")
def audio_sign(token: str, payload: PhotoSignRequest):
    import time
    cloud = os.getenv("CLOUDINARY_CLOUD_NAME", "").strip()
    api_key = os.getenv("CLOUDINARY_API_KEY", "").strip()
    api_secret = os.getenv("CLOUDINARY_API_SECRET", "").strip()
    if not (cloud and api_key and api_secret):
        raise HTTPException(status_code=503, detail="Voice uploads are not configured.")

    _load_owned_verified(token, payload.key)

    moderation = os.getenv("CLOUDINARY_MODERATION", "").strip() or None
    ts = int(time.time())
    public_id = f"{token}_audio"
    params = {"folder": "etoile", "overwrite": "false", "public_id": public_id, "timestamp": ts}
    if moderation:
        params["moderation"] = moderation

    to_sign = "&".join(f"{k}={params[k]}" for k in sorted(params)) + api_secret
    signature = hashlib.sha1(to_sign.encode("utf-8")).hexdigest()

    return {
        "cloud_name": cloud,
        "api_key": api_key,
        "timestamp": ts,
        "signature": signature,
        "folder": "etoile",
        "public_id": public_id,
        "moderation": moderation,
    }


@app.post("/api/tributes/{token}/audio")
def audio_save(token: str, payload: PhotoSaveRequest):
    cloud = os.getenv("CLOUDINARY_CLOUD_NAME", "").strip()
    prefix = f"https://res.cloudinary.com/{cloud}/video/upload/"
    if not cloud or not payload.url.startswith(prefix) or f"/etoile/{token}_audio." not in payload.url:
        raise HTTPException(status_code=400, detail="Invalid audio URL.")

    _load_owned_verified(token, payload.key)

    with db_session() as conn:
        db_execute(conn, "UPDATE tributes SET audio_url = ? WHERE token = ?", (payload.url, token))
    return {"ok": True}


@app.post("/api/webhooks/cashfree")
async def cashfree_webhook(request: Request):
    data = await request.json()
    order_data = data.get("data", {}).get("order", {})
    payment_data = data.get("data", {}).get("payment", {})
    order_id = order_data.get("order_id")
    payment_status = payment_data.get("payment_status")
    cf_payment_id = str(payment_data.get("cf_payment_id") or order_id or "")

    if order_id and payment_status == "SUCCESS":
        try:
            live = cashfree_api_request("GET", f"/orders/{order_id}")
        except HTTPException:
            # Non-2xx makes Cashfree retry the webhook later
            return JSONResponse(status_code=503, content={"received": False})
        if live.get("order_status") != "PAID":
            return {"received": True, "ignored": "order not PAID on Cashfree"}
        with db_session() as conn:
            db_execute(
                conn,
                """
                UPDATE tributes
                SET status = 'VERIFIED', razorpay_payment_id = ?, verified_at = ?
                WHERE razorpay_order_id = ?
                """,
                (cf_payment_id, datetime.now(timezone.utc).isoformat(), order_id),
            )

    return {"received": True}