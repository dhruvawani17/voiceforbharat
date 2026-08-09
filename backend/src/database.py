import json
import sqlite3
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

DB_DIR = Path(__file__).parent.parent / "data"
DB_PATH = DB_DIR / "caller_memory.db"


def init_db() -> None:
    """Initialize the SQLite database table if it doesn't exist."""
    DB_DIR.mkdir(parents=True, exist_ok=True)
    with sqlite3.connect(DB_PATH) as conn:
        cursor = conn.cursor()
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS users (
                user_id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                language_preference TEXT,
                facts TEXT,
                last_interaction TEXT
            )
        """)
        conn.commit()


def get_user_info(identifier: str) -> dict[str, Any] | None:
    """Look up a user record by user_id or by name.

    Returns the user dictionary or None if not found.
    """
    if not identifier or not identifier.strip():
        return None

    init_db()
    clean_id = identifier.strip()
    with sqlite3.connect(DB_PATH) as conn:
        conn.row_factory = sqlite3.Row
        cursor = conn.cursor()

        # Try exact user_id match
        cursor.execute("SELECT * FROM users WHERE user_id = ?", (clean_id,))
        row = cursor.fetchone()

        # Try case-insensitive name match if user_id wasn't found
        if not row:
            cursor.execute("SELECT * FROM users WHERE LOWER(name) = LOWER(?)", (clean_id,))
            row = cursor.fetchone()

        if row:
            facts_dict = {}
            if row["facts"]:
                try:
                    facts_dict = json.loads(row["facts"])
                except json.JSONDecodeError:
                    facts_dict = {}

            return {
                "user_id": row["user_id"],
                "name": row["name"],
                "language_preference": row["language_preference"] or "hi",
                "facts": facts_dict,
                "last_interaction": row["last_interaction"],
            }
    return None


def save_user_info(
    name: str,
    language_preference: str = "hi",
    facts: dict[str, Any] | None = None,
    user_id: str | None = None,
) -> dict[str, Any]:
    """Save or update caller information in SQLite database."""
    init_db()
    facts = facts or {}
    clean_name = name.strip()
    if not user_id or not user_id.strip():
        user_id = clean_name.lower().replace(" ", "_")
    else:
        user_id = user_id.strip()

    timestamp = datetime.now(timezone.utc).isoformat()
    facts_json = json.dumps(facts, ensure_ascii=False)

    with sqlite3.connect(DB_PATH) as conn:
        cursor = conn.cursor()
        cursor.execute(
            """
            INSERT INTO users (user_id, name, language_preference, facts, last_interaction)
            VALUES (?, ?, ?, ?, ?)
            ON CONFLICT(user_id) DO UPDATE SET
                name = excluded.name,
                language_preference = excluded.language_preference,
                facts = excluded.facts,
                last_interaction = excluded.last_interaction
            """,
            (user_id, clean_name, language_preference, facts_json, timestamp),
        )
        conn.commit()

    return {
        "user_id": user_id,
        "name": clean_name,
        "language_preference": language_preference,
        "facts": facts,
        "last_interaction": timestamp,
    }


def delete_user_info(identifier: str) -> bool:
    """Delete caller information from SQLite database ('forget me')."""
    if not identifier or not identifier.strip():
        return False
    init_db()
    clean_id = identifier.strip()
    with sqlite3.connect(DB_PATH) as conn:
        cursor = conn.cursor()
        cursor.execute(
            "DELETE FROM users WHERE user_id = ? OR LOWER(name) = LOWER(?)",
            (clean_id, clean_id),
        )
        rows_affected = cursor.rowcount
        conn.commit()
        return rows_affected > 0
