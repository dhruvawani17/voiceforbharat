import argparse
import json
import sys
from pathlib import Path

# Add src to python import path
src_dir = Path(__file__).parent.parent / "src"
if str(src_dir) not in sys.path:
    sys.path.insert(0, str(src_dir))

from database import add_call_log, get_call_analytics_summary, init_db


def main():
    parser = argparse.ArgumentParser(description="Manage Voice Agent Call Analytics")
    parser.add_argument("--action", choices=["summary", "list", "add_test_call"], default="summary")
    parser.add_argument("--channel", default=None, help="Filter by channel: Browser, SIP, Outbound, All")
    parser.add_argument("--status", default=None, help="Filter by status: SUCCESS, FAILED, IN_PROGRESS, All")
    parser.add_argument("--search", default=None, help="Search query for call ID, room, or summary")
    parser.add_argument("--limit", type=int, default=50, help="Max records to return")
    
    # Arguments for add_test_call
    parser.add_argument("--call-id", default=None)
    parser.add_argument("--room-name", default="test_room")
    parser.add_argument("--failure-category", default=None)
    parser.add_argument("--success-outcome", default=None)
    parser.add_argument("--duration", type=int, default=45)
    parser.add_argument("--summary", default="Test call executed successfully.")
    parser.add_argument("--tools-used", default="[]")
    parser.add_argument("--caller-id", default="Browser Test Caller")

    args = parser.parse_args()
    init_db()

    if args.action == "summary" or args.action == "list":
        res = get_call_analytics_summary(
            channel_filter=args.channel,
            status_filter=args.status,
            search_query=args.search,
            limit=args.limit,
        )
        print(json.dumps(res, ensure_ascii=False, indent=2))

    elif args.action == "add_test_call":
        import time
        cid = args.call_id or f"test_call_{int(time.time())}"
        st = args.status.upper() if args.status and args.status.lower() != "all" else "SUCCESS"
        ch = args.channel if args.channel and args.channel.lower() != "all" else "Browser"

        tools = []
        if args.tools_used:
            try:
                tools = json.loads(args.tools_used)
            except Exception:
                tools = [args.tools_used]

        res = add_call_log(
            call_id=cid,
            room_name=args.room_name,
            channel=ch,
            status=st,
            failure_category=args.failure_category,
            success_outcome=args.success_outcome,
            duration_seconds=args.duration,
            summary=args.summary,
            tools_used=tools,
            caller_id=args.caller_id,
        )
        print(json.dumps({"success": True, "record": res}, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
