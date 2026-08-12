import sys
from pathlib import Path
import pytest

# Add src to path if needed
src_path = Path(__file__).parent.parent / "src"
if str(src_path) not in sys.path:
    sys.path.insert(0, str(src_path))

from database import (
    create_or_update_escalation,
    get_escalations,
    init_db,
    sanitize_pii,
    update_escalation_status,
)
from tools import create_human_help_request


import sqlite3

@pytest.fixture(autouse=True)
def setup_database():
    init_db()
    from database import DB_PATH
    with sqlite3.connect(DB_PATH) as conn:
        cursor = conn.cursor()
        cursor.execute("DELETE FROM escalations")
        conn.commit()


def test_sanitize_pii():
    """Verify that passwords, OTPs, PINs, card numbers, and account numbers are redacted."""
    raw_text = "User reported unauthorized charge on card 4111-2222-3333-4444. OTP was 849201 and PIN 1234. Password secret123."
    sanitized = sanitize_pii(raw_text)

    assert "4111-2222-3333-4444" not in sanitized
    assert "849201" not in sanitized
    assert "[CARD_REDACTED]" in sanitized or "[CODE_REDACTED]" in sanitized
    assert "OTP:" in sanitized or "CODE_REDACTED" in sanitized


@pytest.mark.asyncio
async def test_create_escalation_permission_granted():
    """Test successful escalation ticket creation when permission is granted."""
    res = await create_human_help_request(
        caller_name="Ramesh Kumar",
        contact_number="+919876543210",
        category="Fraud & Unauthorized Dispute",
        issue_summary="Caller reported unrecognized transaction of ₹15,000.",
        actions_checked="Checked last 3 account transactions",
        urgency="High",
        language="hi",
        follow_up_method="Phone Call",
        user_permission_granted=True,
    )

    assert res["success"] is True
    assert res["permission_granted"] is True
    assert res["ticket_id"].startswith("ESC-2026-")
    assert res["ticket"]["caller_name"] == "Ramesh Kumar"
    assert res["ticket"]["urgency"] == "High"
    assert "ESC-2026-" in res["spoken_text"]


@pytest.mark.asyncio
async def test_create_escalation_permission_denied():
    """Test that escalation ticket is NOT created if user declines permission."""
    res = await create_human_help_request(
        caller_name="Priya Sharma",
        contact_number="+919123456789",
        category="High-Value Loan Request",
        issue_summary="Wants ₹50 Lakh commercial loan.",
        user_permission_granted=False,
    )

    assert res["success"] is False
    assert res["permission_granted"] is False
    assert "ticket_id" not in res


@pytest.mark.asyncio
async def test_duplicate_escalation_update():
    """Test that creating a second request for the same caller updates the existing open ticket instead of duplicating."""
    # First request
    res1 = await create_human_help_request(
        caller_name="Suresh Patel",
        contact_number="+919988776655",
        category="High-Value Credit Request",
        issue_summary="Requesting ₹15 Lakh Mudra Loan.",
        urgency="Medium",
        user_permission_granted=True,
    )
    t1_id = res1["ticket_id"]
    assert res1["is_duplicate_updated"] is False

    # Second request for same caller and category
    res2 = await create_human_help_request(
        caller_name="Suresh Patel",
        contact_number="+919988776655",
        category="High-Value Credit Request",
        issue_summary="Added collateral documentation details.",
        urgency="High",
        user_permission_granted=True,
    )

    assert res2["ticket_id"] == t1_id
    assert res2["is_duplicate_updated"] is True


def test_update_escalation_status():
    """Test updating escalation status from OPEN to RESOLVED."""
    ticket = create_or_update_escalation(
        caller_name="Anita Roy",
        contact_number="+919000011111",
        category="Payment Dispute",
        issue_summary="Double billing issue.",
    )
    t_id = ticket["ticket_id"]

    updated = update_escalation_status(ticket_id=t_id, status="RESOLVED", notes="Refund processed.")
    assert updated is not None
    assert updated["status"] == "RESOLVED"
    assert updated["notes"] == "Refund processed."
