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

        cursor.execute("""
            CREATE TABLE IF NOT EXISTS outbound_calls (
                call_id TEXT PRIMARY KEY,
                recipient_name TEXT NOT NULL,
                phone_number TEXT NOT NULL,
                scheme_name TEXT NOT NULL,
                deadline_date TEXT,
                status TEXT NOT NULL DEFAULT 'PENDING',
                attempts INTEGER DEFAULT 0,
                max_retries INTEGER DEFAULT 3,
                next_retry_at TEXT,
                created_at TEXT NOT NULL,
                last_updated TEXT NOT NULL,
                notes TEXT
            )
        """)

        cursor.execute("""
            CREATE TABLE IF NOT EXISTS opt_outs (
                identifier TEXT PRIMARY KEY,
                opted_out_at TEXT NOT NULL,
                reason TEXT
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


def create_outbound_call_log(
    call_id: str,
    recipient_name: str,
    phone_number: str,
    scheme_name: str,
    deadline_date: str = "",
    max_retries: int = 3,
) -> dict[str, Any]:
    """Create a new outbound call log entry in SQLite database."""
    init_db()
    now_iso = datetime.now(timezone.utc).isoformat()
    with sqlite3.connect(DB_PATH) as conn:
        cursor = conn.cursor()
        cursor.execute(
            """
            INSERT INTO outbound_calls
            (call_id, recipient_name, phone_number, scheme_name, deadline_date, status, attempts, max_retries, created_at, last_updated)
            VALUES (?, ?, ?, ?, ?, 'PENDING', 0, ?, ?, ?)
            """,
            (call_id, recipient_name, phone_number, scheme_name, deadline_date, max_retries, now_iso, now_iso),
        )
        conn.commit()
    return {
        "call_id": call_id,
        "recipient_name": recipient_name,
        "phone_number": phone_number,
        "scheme_name": scheme_name,
        "deadline_date": deadline_date,
        "status": "PENDING",
        "attempts": 0,
        "max_retries": max_retries,
        "created_at": now_iso,
    }


def update_outbound_call_status(
    call_id: str,
    status: str,
    notes: str = "",
    next_retry_at: str | None = None,
    increment_attempts: bool = True,
) -> None:
    """Update call status, attempt count, retry schedule, and notes for an outbound call."""
    init_db()
    now_iso = datetime.now(timezone.utc).isoformat()
    with sqlite3.connect(DB_PATH) as conn:
        cursor = conn.cursor()
        if increment_attempts:
            cursor.execute(
                """
                UPDATE outbound_calls
                SET status = ?, attempts = attempts + 1, notes = ?, next_retry_at = ?, last_updated = ?
                WHERE call_id = ?
                """,
                (status, notes, next_retry_at, now_iso, call_id),
            )
        else:
            cursor.execute(
                """
                UPDATE outbound_calls
                SET status = ?, notes = ?, next_retry_at = ?, last_updated = ?
                WHERE call_id = ?
                """,
                (status, notes, next_retry_at, now_iso, call_id),
            )
        conn.commit()


def set_caller_opt_out(identifier: str, reason: str = "User requested opt-out during outbound call") -> None:
    """Record an opt-out preference for a phone number or name so outbound calls cease."""
    init_db()
    clean_id = identifier.strip().lower()
    now_iso = datetime.now(timezone.utc).isoformat()
    with sqlite3.connect(DB_PATH) as conn:
        cursor = conn.cursor()
        cursor.execute(
            """
            INSERT INTO opt_outs (identifier, opted_out_at, reason)
            VALUES (?, ?, ?)
            ON CONFLICT(identifier) DO UPDATE SET opted_out_at = excluded.opted_out_at, reason = excluded.reason
            """,
            (clean_id, now_iso, reason),
        )
        conn.commit()


def is_number_opted_out(identifier: str) -> bool:
    """Check if a phone number or caller name has opted out."""
    if not identifier:
        return False
    init_db()
    clean_id = identifier.strip().lower()
    with sqlite3.connect(DB_PATH) as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT identifier FROM opt_outs WHERE LOWER(identifier) = ?", (clean_id,))
        return cursor.fetchone() is not None


def get_outbound_call_history(limit: int = 20) -> list[dict[str, Any]]:
    """Retrieve recent outbound call records from SQLite."""
    init_db()
    with sqlite3.connect(DB_PATH) as conn:
        conn.row_factory = sqlite3.Row
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM outbound_calls ORDER BY created_at DESC LIMIT ?", (limit,))
        rows = cursor.fetchall()
        return [dict(r) for r in rows]

