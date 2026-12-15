import os
import uuid
import hmac
import hashlib
import sqlite3
from datetime import datetime, timezone
from typing import Optional

import razorpay
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field

load_dotenv()

RAZORPAY_KEY_ID = os.getenv("RAZORPAY_KEY_ID", "").strip()
RAZORPAY_KEY_SECRET = os.getenv("RAZORPAY_KEY_SECRET", "").strip()
RAZORPAY_CURRENCY = os.getenv("RAZORPAY_CURRENCY", "INR").strip().upper()
USD_TO_INR_RATE = float(os.getenv("USD_TO_INR_RATE", "85"))
FRONTEND_URL = os.getenv("FRONTEND_URL", "https://etoile-privee.vercel.app").strip()

# Use writable /tmp storage on Render/Linux so it never conflicts with git files
if os.name != "nt" and os.path.isdir("/tmp"):
    DB_PATH = "/tmp/etoile_vault.db"
else:
    DB_PATH = os.path.join(os.path.dirname(__file__), "etoile_vault.db")

app = FastAPI(title="Étoile Privée Secure Vault")

ALLOWED_ORIGINS = [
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
        content={"detail": f"Vault server error: {str(exc)}"},
        headers={
            "Access-Control-Allow-Origin": allow_origin,
            "Access-Control-Allow-Credentials": "true",
        },
    )


def get_db():
    conn = sqlite3.connect(DB_PATH, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    conn = get_db()
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS tributes (
            token TEXT PRIMARY KEY,
            serial_id TEXT UNIQUE NOT NULL,
            recipient_name TEXT NOT NULL,
            sender_name TEXT NOT NULL,
            relationship TEXT NOT NULL,
            nickname TEXT,
            memory_note TEXT,
            message TEXT NOT NULL,
            amount_usd INTEGER NOT NULL,
            amount_subunits INTEGER NOT NULL,
            currency TEXT NOT NULL,
            show_amount INTEGER NOT NULL DEFAULT 1,
            razorpay_order_id TEXT UNIQUE NOT NULL,
            razorpay_payment_id TEXT,
            status TEXT NOT NULL DEFAULT 'PENDING',
            created_at TEXT NOT NULL,
            verified_at TEXT
        )
        """
    )
    conn.commit()
    conn.close()


init_db()


class CreateOrderRequest(BaseModel):
    recipient_name: str = Field(..., min_length=1, max_length=120)
    sender_name: str = Field(..., min_length=1, max_length=120)
    relationship: str = Field(..., min_length=1, max_length=80)
    nickname: Optional[str] = Field(default="", max_length=120)
    memory_note: Optional[str] = Field(default="", max_length=300)
    message: str = Field(..., min_length=5, max_length=2500)
    amount_usd: int = Field(..., ge=1, le=5500)
    show_amount: bool = True
    test_one_rupee: bool = False


class VerifyPaymentRequest(BaseModel):
    token: str
    razorpay_order_id: str
    razorpay_payment_id: str
    razorpay_signature: str


@app.get("/")
def health_check():
    return {"status": "online", "service": "Étoile Privée Secure Vault"}


@app.post("/api/tributes/create-order")
def create_tribute_order(payload: CreateOrderRequest):
    if not RAZORPAY_KEY_ID or not RAZORPAY_KEY_SECRET:
        raise HTTPException(status_code=500, detail="Razorpay secret key is not configured on server.")

    if not payload.test_one_rupee and payload.amount_usd < 1000:
        raise HTTPException(status_code=400, detail="Minimum monument commission is $1,000 USD.")

    if payload.test_one_rupee:
        currency = "INR"
        amount_subunits = 100  # Exact ₹1.00 (100 paise) for live settlement test
    else:
        currency = RAZORPAY_CURRENCY
        if currency == "INR":
            amount_subunits = int(round(payload.amount_usd * USD_TO_INR_RATE * 100))
        else:
            amount_subunits = int(payload.amount_usd * 100)

    token = uuid.uuid4().hex
    serial_id = f"EP-{uuid.uuid4().hex[:6].upper()}"

    try:
        client = razorpay.Client(auth=(RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET))
        rzp_order = client.order.create(
            {
                "amount": amount_subunits,
                "currency": currency,
                "receipt": serial_id,
                "notes": {
                    "token": token,
                    "serial_id": serial_id,
                    "recipient": payload.recipient_name,
                    "sender": payload.sender_name,
                },
            }
        )
    except Exception as exc:
        raise HTTPException(status_code=400, detail=f"Razorpay order creation failed: {str(exc)}")

    try:
        init_db()
        conn = get_db()
        conn.execute(
            """
            INSERT INTO tributes (
                token, serial_id, recipient_name, sender_name, relationship,
                nickname, memory_note, message, amount_usd, amount_subunits,
                currency, show_amount, razorpay_order_id, status, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'PENDING', ?)
            """,
            (
                token,
                serial_id,
                payload.recipient_name,
                payload.sender_name,
                payload.relationship,
                payload.nickname or "",
                payload.memory_note or "",
                payload.message,
                payload.amount_usd,
                amount_subunits,
                currency,
                1 if payload.show_amount else 0,
                rzp_order["id"],
                datetime.now(timezone.utc).isoformat(),
            ),
        )
        conn.commit()
        conn.close()
    except Exception as db_exc:
        raise HTTPException(status_code=500, detail=f"Vault storage error: {str(db_exc)}")

    return {
        "key_id": RAZORPAY_KEY_ID,
        "order_id": rzp_order["id"],
        "amount_subunits": amount_subunits,
        "currency": currency,
        "token": token,
        "serial_id": serial_id,
    }


@app.post("/api/tributes/verify-payment")
def verify_tribute_payment(payload: VerifyPaymentRequest):
    if not RAZORPAY_KEY_SECRET:
        raise HTTPException(status_code=500, detail="Razorpay secret key missing on server.")

    conn = get_db()
    row = conn.execute("SELECT * FROM tributes WHERE token = ?", (payload.token,)).fetchone()
    if not row:
        conn.close()
        raise HTTPException(status_code=404, detail="Tribute record not found.")

    if row["razorpay_order_id"] != payload.razorpay_order_id:
        conn.close()
        raise HTTPException(status_code=400, detail="Order ID mismatch.")

    expected_sig = hmac.new(
        RAZORPAY_KEY_SECRET.encode("utf-8"),
        f"{payload.razorpay_order_id}|{payload.razorpay_payment_id}".encode("utf-8"),
        hashlib.sha256,
    ).hexdigest()

    if not hmac.compare_digest(expected_sig, payload.razorpay_signature):
        conn.close()
        raise HTTPException(status_code=400, detail="Invalid Razorpay payment signature.")

    now_iso = datetime.now(timezone.utc).isoformat()
    conn.execute(
        """
        UPDATE tributes
        SET status = 'VERIFIED', razorpay_payment_id = ?, verified_at = ?
        WHERE token = ?
        """,
        (payload.razorpay_payment_id, now_iso, payload.token),
    )
    conn.commit()
    conn.close()

    return {
        "verified": True,
        "token": payload.token,
        "serial_id": row["serial_id"],
    }


@app.get("/api/tributes/{token}")
def get_verified_tribute(token: str):
    init_db()
    conn = get_db()
    row = conn.execute("SELECT * FROM tributes WHERE token = ?", (token,)).fetchone()
    conn.close()

    if not row:
        raise HTTPException(status_code=404, detail="Tribute link does not exist.")

    if row["status"] != "VERIFIED":
        raise HTTPException(status_code=403, detail="This tribute has not been settled via Razorpay.")

    return {
        "verified": True,
        "token": row["token"],
        "serial_id": row["serial_id"],
        "recipient_name": row["recipient_name"],
        "sender_name": row["sender_name"],
        "relationship": row["relationship"],
        "nickname": row["nickname"],
        "memory_note": row["memory_note"],
        "message": row["message"],
        "amount_usd": row["amount_usd"],
        "show_amount": bool(row["show_amount"]),
    }


@app.post("/api/webhooks/razorpay")
async def razorpay_webhook(request: Request):
    body = await request.body()
    signature = request.headers.get("X-Razorpay-Signature", "")
    if RAZORPAY_KEY_SECRET and signature:
        expected = hmac.new(
            RAZORPAY_KEY_SECRET.encode("utf-8"),
            body,
            hashlib.sha256,
        ).hexdigest()
        if not hmac.compare_digest(expected, signature):
            raise HTTPException(status_code=400, detail="Invalid webhook signature.")

    data = await request.json()
    if data.get("event") == "payment.captured":
        payment_entity = data.get("payload", {}).get("payment", {}).get("entity", {})
        order_id = payment_entity.get("order_id")
        payment_id = payment_entity.get("id")
        if order_id and payment_id:
            init_db()
            conn = get_db()
            conn.execute(
                """
                UPDATE tributes
                SET status = 'VERIFIED', razorpay_payment_id = ?, verified_at = ?
                WHERE razorpay_order_id = ?
                """,
                (payment_id, datetime.now(timezone.utc).isoformat(), order_id),
            )
            conn.commit()
            conn.close()

    return {"received": True}