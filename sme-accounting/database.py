import sqlite3
from datetime import datetime

DB_PATH = "accounting.db"

def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    conn = get_db()
    conn.execute("""
        CREATE TABLE IF NOT EXISTS transactions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            type TEXT NOT NULL,          -- 'income' or 'expense'
            amount REAL NOT NULL,
            category TEXT NOT NULL,
            description TEXT,
            raw_input TEXT,              -- original user text
            confidence INTEGER,
            created_at TEXT DEFAULT (datetime('now'))
        )
    """)
    conn.commit()
    conn.close()
    print("✅ Database initialized")
