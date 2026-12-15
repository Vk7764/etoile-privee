import os
import hmac
import hashlib
import secrets
import sqlite3
from datetime import datetime, timezone
from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from dotenv import load_dotenv
import razorpay

load_dotenv()

RAZORPAY_KEY_ID = os.getenv("RAZORPAY_KEY_ID", "")
RAZORPAY_KEY_SECRET = os.getenv("RAZORPAY_KEY_SECRET", "")
RAZORPAY_CURRENCY = os.getenv("RAZORPAY_CURRENCY", "INR").upper()
USD_TO_INR_RATE = float(os.getenv("USD_TO_INR_RATE", "85"))
FRONTEND_URL = os.getenv("FRONTEND_URL", "http://localhost:5173").rstrip("/")

client = razorpay.Client(auth=(RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET))

app = FastAPI(title="Étoile Privée Payment & Vault Verification API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

DB_PATH = os.path.join(os.path.dirname(__file__), "etoile_vault.db")


def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    conn = get_db()
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS tributes (
            token TEXT PRIMARY KEY,
            serial_id TEXT NOT NULL,
            recipient_name TEXT NOT NULL,
            sender_name TEXT NOT NULL,
            relationship TEXT NOT NULL,
            nickname TEXT,
            memory_note TEXT,
            message TEXT NOT NULL,
            amount_usd INTEGER NOT NULL,
            charged_currency TEXT NOT NULL,
            charged_subunits INTEGER NOT NULL,
            show_amount INTEGER NOT NULL DEFAULT 1,
            razorpay_order_id TEXT UNIQUE,
            razorpay_payment_id TEXT,
            status TEXT NOT NULL DEFAULT 'PENDING',
            created_at TEXT NOT NULL,
            paid_at TEXT
        )
        """
    )
    conn.commit()
    conn.close()


init_db()


class CreateOrderRequest(BaseModel):
    recipient_name: str = Field(..., min_length=1, max_length=80)
    sender_name: str = Field(..., min_length=1, max_length=80)
    relationship: str = Field(..., min_length=1, max_length=60)
    nickname: str = Field(default="", max_length=80)
    memory_note: str = Field(default="", max_length=300)
    message: str = Field(..., min_length=5, max_length=2000)
    amount_usd: int = Field(..., ge=1000)
    show_amount: bool = True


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
    if not RAZORPAY_KEY_ID or not RAZORPAY_KEY_SECRET or "YAHAN_" in RAZORPAY_KEY_SECRET:
        raise HTTPException(status_code=500, detail="Razorpay secret key is not configured on server.")

    if payload.amount_usd < 1000:
        raise HTTPException(status_code=400, detail="Minimum tribute devotion is $1,000 USD.")

    token = f"ep_{secrets.token_urlsafe(18)}"
    serial_id = f"EP-2026-{secrets.randbelow(8999) + 1000}"

    if RAZORPAY_CURRENCY == "USD":
        charged_currency = "USD"
        charged_subunits = int(payload.amount_usd * 100)
    else:
        charged_currency = "INR"
        charged_subunits = int(round(payload.amount_usd * USD_TO_INR_RATE * 100))

    try:
        rzp_order = client.order.create(
            {
                "amount": charged_subunits,
                "currency": charged_currency,
                "receipt": serial_id,
                "notes": {
                    "tribute_token": token,
                    "serial_id": serial_id,
                    "recipient": payload.recipient_name,
                    "sender": payload.sender_name,
                    "amount_usd": str(payload.amount_usd),
                },
            }
        )
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"Razorpay order creation failed: {str(exc)}")

    conn = get_db()
    conn.execute(
        """
        INSERT INTO tributes (
            token, serial_id, recipient_name, sender_name, relationship,
            nickname, memory_note, message, amount_usd, charged_currency,
            charged_subunits, show_amount, razorpay_order_id, status, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'PENDING', ?)
        """,
        (
            token,
            serial_id,
            payload.recipient_name.strip(),
            payload.sender_name.strip(),
            payload.relationship.strip(),
            payload.nickname.strip(),
            payload.memory_note.strip(),
            payload.message.strip(),
            payload.amount_usd,
            charged_currency,
            charged_subunits,
            1 if payload.show_amount else 0,
            rzp_order["id"],
            datetime.now(timezone.utc).isoformat(),
        ),
    )
    conn.commit()
    conn.close()

    return {
        "token": token,
        "serial_id": serial_id,
        "key_id": RAZORPAY_KEY_ID,
        "order_id": rzp_order["id"],
        "amount_subunits": charged_subunits,
        "currency": charged_currency,
        "amount_usd": payload.amount_usd,
    }


@app.post("/api/tributes/verify-payment")
def verify_tribute_payment(payload: VerifyPaymentRequest):
    conn = get_db()
    row = conn.execute("SELECT * FROM tributes WHERE token = ?", (payload.token,)).fetchone()
    if not row:
        conn.close()
        raise HTTPException(status_code=404, detail="Tribute record not found.")

    if row["razorpay_order_id"] != payload.razorpay_order_id:
        conn.close()
        raise HTTPException(status_code=400, detail="Order ID mismatch.")

    try:
        client.utility.verify_payment_signature(
            {
                "razorpay_order_id": payload.razorpay_order_id,
                "razorpay_payment_id": payload.razorpay_payment_id,
                "razorpay_signature": payload.razorpay_signature,
            }
        )
    except Exception:
        conn.close()
        raise HTTPException(status_code=400, detail="Invalid Razorpay payment signature.")

    try:
        payment_info = client.payment.fetch(payload.razorpay_payment_id)
        if payment_info.get("status") not in ("captured", "authorized"):
            conn.close()
            raise HTTPException(status_code=400, detail="Payment not captured yet.")
        if int(payment_info.get("amount", 0)) != int(row["charged_subunits"]):
            conn.close()
            raise HTTPException(status_code=400, detail="Paid amount mismatch.")
    except HTTPException:
        raise
    except Exception as exc:
        conn.close()
        raise HTTPException(status_code=502, detail=f"Could not confirm payment with Razorpay: {str(exc)}")

    paid_at = datetime.now(timezone.utc).isoformat()
    conn.execute(
        """
        UPDATE tributes
        SET status = 'PAID', razorpay_payment_id = ?, paid_at = ?
        WHERE token = ?
        """,
        (payload.razorpay_payment_id, paid_at, payload.token),
    )
    conn.commit()
    conn.close()

    return {
        "verified": True,
        "token": payload.token,
        "serial_id": row["serial_id"],
        "share_url": f"{FRONTEND_URL}/?tribute={payload.token}",
    }


@app.get("/api/tributes/{token}")
def get_verified_tribute(token: str):
    conn = get_db()
    row = conn.execute("SELECT * FROM tributes WHERE token = ?", (token,)).fetchone()
    conn.close()

    if not row:
        raise HTTPException(status_code=404, detail="Tribute not found.")

    if row["status"] != "PAID":
        raise HTTPException(
            status_code=403,
            detail="Payment verification pending. This tribute cannot be opened or downloaded until settled.",
        )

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
        "paid_at": row["paid_at"],
    }


@app.post("/api/webhooks/razorpay")
async def razorpay_webhook(request: Request):
    webhook_secret = os.getenv("RAZORPAY_WEBHOOK_SECRET", "")
    body = await request.body()
    signature = request.headers.get("X-Razorpay-Signature", "")

    if webhook_secret:
        expected = hmac.new(webhook_secret.encode(), body, hashlib.sha256).hexdigest()
        if not hmac.compare_digest(expected, signature):
            raise HTTPException(status_code=400, detail="Invalid webhook signature.")

    data = await request.json()
    if data.get("event") == "payment.captured":
        entity = data.get("payload", {}).get("payment", {}).get("entity", {})
        order_id = entity.get("order_id")
        payment_id = entity.get("id")
        if order_id:
            conn = get_db()
            conn.execute(
                """
                UPDATE tributes
                SET status = 'PAID', razorpay_payment_id = ?, paid_at = ?
                WHERE razorpay_order_id = ? AND status != 'PAID'
                """,
                (payment_id, datetime.now(timezone.utc).isoformat(), order_id),
            )
            conn.commit()
            conn.close()

    return {"received": True}