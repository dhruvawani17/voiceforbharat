#!/usr/bin/env python3
"""
CLI script to query, update, and manage human escalation requests for FinSaathi.
Allows frontend Next.js API routes to securely interact with the backend SQLite database
and trigger outbound resolution callbacks.
"""

import argparse
import json
import sys
from pathlib import Path

# Add src to path
src_path = Path(__file__).parent.parent / "src"
if str(src_path) not in sys.path:
    sys.path.insert(0, str(src_path))

from database import get_escalations, update_escalation_status
from outbound_service import outbound_manager


def main():
    parser = argparse.ArgumentParser(description="FinSaathi Escalation Manager CLI")
    parser.add_argument("--action", choices=["list", "update"], required=True, help="Action to perform")
    parser.add_argument("--status", type=str, default="", help="Status filter for list, or target status for update")
    parser.add_argument("--ticket-id", type=str, default="", help="Ticket ID for update")
    parser.add_argument("--notes", type=str, default="Updated by supervisor", help="Notes for update")
    parser.add_argument("--callback", action="store_true", help="Trigger outbound callback on resolution")
    parser.add_argument("--limit", type=int, default=50, help="Max items for list")

    args = parser.parse_args()

    if args.action == "list":
        tickets = get_escalations(status_filter=args.status if args.status else None, limit=args.limit)
        print(json.dumps({"success": True, "tickets": tickets}, ensure_ascii=False, indent=2))

    elif args.action == "update":
        if not args.ticket_id:
            print(json.dumps({"success": False, "error": "Missing --ticket-id"}, ensure_ascii=False))
            sys.exit(1)

        updated_ticket = update_escalation_status(
            ticket_id=args.ticket_id,
            status=args.status or "RESOLVED",
            notes=args.notes,
        )

        if not updated_ticket:
            print(json.dumps({"success": False, "error": f"Ticket {args.ticket_id} not found"}, ensure_ascii=False))
            sys.exit(1)

        callback_result = None
        if args.callback and updated_ticket.get("contact_number"):
            # Trigger resolution callback via Day 6 outbound call engine
            contact = updated_ticket["contact_number"]
            name = updated_ticket.get("caller_name", "Citizen")
            ticket_id = updated_ticket["ticket_id"]

            callback_result = outbound_manager.initiate_outbound_call(
                phone_number=contact if contact.startswith("+") or "sip:" in contact else "sip:youngauraa@sip.linphone.org",
                recipient_name=name,
                scheme_name=f"Escalation Resolution ({ticket_id})",
                deadline_date="Today",
                mode="simulated",
            )

        print(json.dumps({"success": True, "ticket": updated_ticket, "callback": callback_result}, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
