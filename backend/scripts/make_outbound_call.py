#!/usr/bin/env python3
"""
CLI script to trigger outbound calls for FinSaathi AI Voice Assistant (Day 6).

Usage:
  python scripts/make_outbound_call.py --phone "+919876543210" --name "Ramesh Kumar" --scheme "PM Mudra Loan" --deadline "Friday" --mode "simulated"
"""

import argparse
import json
import logging
import sys
from pathlib import Path

# Ensure backend directory is in sys.path
sys.path.insert(0, str(Path(__file__).parent.parent / "src"))

try:
    from outbound_service import outbound_manager
except ImportError:
    from src.outbound_service import outbound_manager

logging.basicConfig(level=logging.INFO, format="%(asctime)s - %(name)s - %(levelname)s - %(message)s")
logger = logging.getLogger("make_outbound_call")


def main():
    parser = argparse.ArgumentParser(description="Trigger an outbound call using FinSaathi Voice Agent.")
    parser.add_argument("--to", help="Recipient phone number or SIP ID (e.g. +919876543210 or youngauraa)")
    parser.add_argument("--phone", help="Recipient phone number (alias for --to)")
    parser.add_argument("--name", default="Dhruva Wani", help="Recipient full name")
    parser.add_argument("--scheme", default="PM Mudra Loan", help="Government / Financial Scheme name")
    parser.add_argument("--deadline", default="Friday", help="Deadline day or date")
    parser.add_argument("--mode", choices=["twilio", "sip", "simulated"], default="sip", help="Call dispatch mode")
    parser.add_argument("--outcome", choices=["CONNECTED", "NO_ANSWER", "BUSY", "VOICEMAIL", "OPTED_OUT"], help="Evaluate outcome post call")

    args = parser.parse_args()
    target_phone = args.to or args.phone or "youngauraa"

    print(f"\n=======================================================")
    print(f"  FinSaathi Outbound Call Trigger (Day 6 - Murf Falcon)")
    print(f"=======================================================")
    print(f"  Recipient Name : {args.name}")
    print(f"  Phone Number   : {target_phone}")
    print(f"  Scheme Name    : {args.scheme}")
    print(f"  Deadline Date  : {args.deadline}")
    print(f"  Dispatch Mode  : {args.mode}")
    print(f"=======================================================\n")

    res = outbound_manager.initiate_outbound_call(
        phone_number=target_phone,
        recipient_name=args.name,
        scheme_name=args.scheme,
        deadline_date=args.deadline,
        mode=args.mode,
    )

    print(json.dumps(res, indent=2, ensure_ascii=False))

    if args.outcome and res.get("call_id"):
        print(f"\nEvaluating outcome '{args.outcome}' for Call ID: {res['call_id']}...")
        outcome_res = outbound_manager.evaluate_call_outcome(call_id=res["call_id"], outcome=args.outcome)
        print(json.dumps(outcome_res, indent=2, ensure_ascii=False))


if __name__ == "__main__":
    main()
