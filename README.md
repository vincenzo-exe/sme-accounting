# Hisabi

Smart accounting for small Moroccan businesses. Type a transaction in Darija → AI understands → Dashboard updates.

## Quick Start

**Backend:**
```bash
cd sme-accounting
pip install -r requirements.txt
# Add GROQ_API_KEY to .env
uvicorn main:app --reload
```

**Frontend:**
```bash
cd sme-frontend
npm install
npm run dev
```

Open http://localhost:5173

## What It Does

- **Input**: Type transaction in Darija/French (e.g., "bght 3 boîtes sardine b 230 DH")
- **AI parses it**: Type, amount, category, confidence
- **You confirm**: Save to database
- **Dashboard updates**: Charts, balance, alerts

## Features

- 🎤 Voice input
- 📊 Real-time charts (income/expense by category)
- 🚨 Low balance alert
- 🌙 Light/Dark theme
- 📱 Mobile responsive

## Stack

- Backend: FastAPI + SQLite + Groq API
- Frontend: React + Recharts

## Files

```
sme-accounting/
├── main.py          # API endpoints
├── database.py      # SQLite
├── ai_parser.py     # Groq integration
└── .env             # API key

sme-frontend/
└── src/App.jsx      # UI
```

## Test

Go to http://localhost:8000/docs and try `/parse`:
```json
{ "text": "bght 3 boîtes sardine b 230 DH" }
```

Should return:
```json
{
  "type": "expense",
  "amount": 230,
  "category": "stock",
  "description": "Achat sardines",
  "confidence": 100
}
```

---

**EMSI Inventors Cup 2**