from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from database import init_db, get_db
from ai_parser import parse_transaction

app = FastAPI(title="SME Accounting API")

# Allow React frontend to call this API
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize DB on startup
@app.on_event("startup")
def startup():
    init_db()


# ── Models ────────────────────────────────────────────────

class TransactionInput(BaseModel):
    text: str  # raw user input in Darija/French

class TransactionConfirm(BaseModel):
    type: str
    amount: float
    category: str
    description: str
    confidence: int
    raw_input: str


# ── Endpoints ─────────────────────────────────────────────

@app.get("/")
def root():
    return {"status": "SME Accounting API is running"}


@app.post("/parse")
def parse(data: TransactionInput):
    """
    Step 1: User sends raw text → AI parses it → returns preview (not saved yet).
    Frontend shows the parsed result for user to confirm before saving.
    """
    if not data.text.strip():
        raise HTTPException(status_code=400, detail="Empty input")

    try:
        parsed = parse_transaction(data.text)
        parsed["raw_input"] = data.text
        return parsed
    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"AI parsing failed: {str(e)}")


@app.post("/transactions")
def save_transaction(data: TransactionConfirm):
    """
    Step 2: User confirms → save to DB.
    """
    conn = get_db()
    cursor = conn.execute(
        """INSERT INTO transactions (type, amount, category, description, raw_input, confidence)
           VALUES (?, ?, ?, ?, ?, ?)""",
        (data.type, data.amount, data.category, data.description, data.raw_input, data.confidence)
    )
    conn.commit()
    transaction_id = cursor.lastrowid
    conn.close()
    return {"id": transaction_id, "message": "Transaction saved"}


@app.get("/transactions")
def get_transactions(limit: int = 50):
    """Get recent transactions."""
    conn = get_db()
    rows = conn.execute(
        "SELECT * FROM transactions ORDER BY created_at DESC LIMIT ?", (limit,)
    ).fetchall()
    conn.close()
    return [dict(row) for row in rows]


@app.get("/summary")
def get_summary():
    """
    Dashboard summary:
    - Total income / expenses / net
    - Breakdown by category
    - Low balance alert (if net < 1000 DH)
    """
    conn = get_db()

    totals = conn.execute("""
        SELECT
            COALESCE(SUM(CASE WHEN type='income' THEN amount ELSE 0 END), 0) as total_income,
            COALESCE(SUM(CASE WHEN type='expense' THEN amount ELSE 0 END), 0) as total_expense
        FROM transactions
    """).fetchone()

    by_category = conn.execute("""
        SELECT category, type,
               SUM(amount) as total,
               COUNT(*) as count
        FROM transactions
        GROUP BY category, type
        ORDER BY total DESC
    """).fetchall()

    daily = conn.execute("""
        SELECT
            DATE(created_at) as date,
            SUM(CASE WHEN type='income' THEN amount ELSE 0 END) as income,
            SUM(CASE WHEN type='expense' THEN amount ELSE 0 END) as expense
        FROM transactions
        GROUP BY DATE(created_at)
        ORDER BY date ASC
    """).fetchall()

    conn.close()

    net = totals["total_income"] - totals["total_expense"]

    return {
        "total_income": totals["total_income"],
        "total_expense": totals["total_expense"],
        "net": net,
        "low_balance_alert": net < 1000,
        "by_category": [dict(r) for r in by_category],
        "daily": [dict(r) for r in daily],
    }


@app.delete("/transactions/{transaction_id}")
def delete_transaction(transaction_id: int):
    """Delete a transaction by ID."""
    conn = get_db()
    conn.execute("DELETE FROM transactions WHERE id = ?", (transaction_id,))
    conn.commit()
    conn.close()
    return {"message": "Deleted"}
