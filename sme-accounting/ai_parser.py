import os
import json
from groq import Groq
from dotenv import load_dotenv

load_dotenv()

client = Groq(api_key=os.getenv("GROQ_API_KEY"))

SYSTEM_PROMPT = """You are an accounting assistant for small Moroccan businesses.
The user will describe a transaction in Darija, French, Arabic, or a mix of all three.
Extract and return ONLY valid JSON with no explanation, no markdown, no backticks:
{
  "type": "expense" | "income",
  "amount": number,
  "category": "stock" | "transport" | "salary" | "vente" | "utilities" | "other",
  "description": "short label in French",
  "confidence": 0-100
}

Rules:
- "bght" / "achté" / "شريت" = expense (purchase)
- "baat" / "vendu" / "بعت" = income (sale)
- amount is always a positive number
- description must always be in French, short (2-4 words max)
- if amount is unclear or missing, set confidence below 50
- category "stock" = inventory / raw materials / products bought for resale
- category "vente" = sales revenue
- category "salary" = wages paid to employees
- category "transport" = delivery, fuel, shipping
- category "utilities" = electricity, water, internet, rent
- category "other" = anything else
"""

def parse_transaction(user_input: str) -> dict:
    """
    Takes a raw user input like "bght 3 boîtes sardine b 230 DH"
    Returns parsed transaction dict or raises an error.
    """
    response = client.chat.completions.create(
        model="llama-3.3-70b-versatile",  # current Groq free model, handles Darija/French well
        messages=[
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user", "content": user_input}
        ],
        temperature=0.1,  # low temp = more consistent JSON output
        max_tokens=200,
    )

    raw = response.choices[0].message.content.strip()

    # Strip any accidental markdown backticks
    raw = raw.replace("```json", "").replace("```", "").strip()

    parsed = json.loads(raw)

    # Validate required fields
    required = ["type", "amount", "category", "description", "confidence"]
    for field in required:
        if field not in parsed:
            raise ValueError(f"Missing field: {field}")

    if parsed["type"] not in ["income", "expense"]:
        raise ValueError("Invalid type")

    if not isinstance(parsed["amount"], (int, float)) or parsed["amount"] <= 0:
        raise ValueError("Invalid amount")

    return parsed