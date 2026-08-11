"""
Outbound Calling Service for FinSaathi AI Voice Assistant.
Supports Twilio PSTN dispatch, LiveKit SIP trunks, call logging, outcome evaluation, and automated retries.
"""

import asyncio
import json
import logging
import os
import uuid
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any

from dotenv import find_dotenv, load_dotenv

try:
    from database import (
        create_outbound_call_log,
        get_outbound_call_history,
        is_number_opted_out,
        set_caller_opt_out,
        update_outbound_call_status,
    )
except ImportError:
    from src.database import (
        create_outbound_call_log,
        get_outbound_call_history,
        is_number_opted_out,
        set_caller_opt_out,
        update_outbound_call_status,
    )

logger = logging.getLogger("agent.outbound_service")

# Load environment variables
backend_dir = Path(__file__).parent.parent
env_local = backend_dir / ".env.local"
if env_local.exists():
    load_dotenv(dotenv_path=env_local, override=True)
else:
    load_dotenv(find_dotenv(".env.local"), override=True)
load_dotenv(find_dotenv(".env"))


class OutboundCallManager:
    """Manages outbound phone calls via Twilio REST API and LiveKit SIP service."""

    def __init__(self) -> None:
        self.twilio_account_sid = os.getenv("TWILIO_ACCOUNT_SID")
        self.twilio_auth_token = os.getenv("TWILIO_AUTH_TOKEN")
        self.twilio_api_key = os.getenv("TWILIO_API_KEY")
        self.twilio_api_secret = os.getenv("TWILIO_API_SECRET")
        self.twilio_phone_number = os.getenv("TWILIO_PHONE_NUMBER")
        self.livekit_url = os.getenv("LIVEKIT_URL")
        self.livekit_api_key = os.getenv("LIVEKIT_API_KEY")
        self.livekit_api_secret = os.getenv("LIVEKIT_API_SECRET")
        self.sip_trunk_id = os.getenv("LIVEKIT_SIP_TRUNK_ID")
        self.linphone_sip_uri = os.getenv("LINPHONE_SIP_URI", "sip:youngauraa@sip.linphone.org")
        self.sip_outbound_host = os.getenv("SIP_OUTBOUND_HOST", "sip.linphone.org")

    def initiate_outbound_call(
        self,
        phone_number: str,
        recipient_name: str = "Valued Citizen",
        scheme_name: str = "PM Mudra Loan",
        deadline_date: str = "Friday",
        mode: str = "simulated",  # 'twilio', 'sip', or 'simulated'
    ) -> dict[str, Any]:
        """Trigger an outbound call to a recipient, verifying opt-out status first."""
        clean_phone = phone_number.strip()
        call_id = f"outbound_{uuid.uuid4().hex[:8]}"

        # Step 1: Check opt-out database first!
        if is_number_opted_out(clean_phone) or is_number_opted_out(recipient_name):
            logger.warning(f"Aborting outbound call: '{clean_phone}' / '{recipient_name}' is in DO NOT CALL list.")
            create_outbound_call_log(
                call_id=call_id,
                recipient_name=recipient_name,
                phone_number=clean_phone,
                scheme_name=scheme_name,
                deadline_date=deadline_date,
            )
            update_outbound_call_status(
                call_id=call_id,
                status="OPTED_OUT",
                notes="Blocked by Do Not Call register prior to dial.",
                increment_attempts=False,
            )
            return {
                "success": False,
                "call_id": call_id,
                "status": "OPTED_OUT",
                "message": f"Recipient '{recipient_name}' ({clean_phone}) has opted out of outbound calls.",
            }

        # Step 2: Create call record in database
        log_entry = create_outbound_call_log(
            call_id=call_id,
            recipient_name=recipient_name,
            phone_number=clean_phone,
            scheme_name=scheme_name,
            deadline_date=deadline_date,
        )

        logger.info(f"Initiating outbound call (ID: {call_id}, Mode: {mode}) to {recipient_name} ({clean_phone})...")

        # Step 3: Dispatch call based on specified mode
        if mode == "twilio":
            return self._dispatch_twilio_call(call_id, clean_phone, recipient_name, scheme_name, deadline_date)
        elif mode == "sip":
            return self._dispatch_livekit_sip_call(call_id, clean_phone, recipient_name, scheme_name, deadline_date)
        else:
            # Default / Interactive Simulated Dispatch
            update_outbound_call_status(
                call_id=call_id,
                status="INITIATED",
                notes="Outbound session dispatched to LiveKit agent room.",
            )
            return {
                "success": True,
                "call_id": call_id,
                "status": "INITIATED",
                "phone_number": clean_phone,
                "recipient_name": recipient_name,
                "scheme_name": scheme_name,
                "deadline_date": deadline_date,
                "opening_script": (
                    f"नमस्ते {recipient_name} जी! मैं भारत फाइनेंस से फिनसाथी बोल रही हूँ। "
                    f"आपके {scheme_name} आवेदन पत्र को जमा करने की अंतिम तिथि {deadline_date} को समाप्त हो रही है। "
                    f"यदि आप ऐसी सूचनात्मक कॉल्स प्राप्त नहीं करना चाहते हैं, तो आप किसी भी समय मुझसे 'स्टॉप' या 'ऑप्ट आउट' कह सकते हैं।"
                ),
            }

    def _dispatch_twilio_call(
        self,
        call_id: str,
        phone_number: str,
        recipient_name: str,
        scheme_name: str,
        deadline_date: str,
    ) -> dict[str, Any]:
        """Dispatch call using Twilio REST API (supports API Key SID/Secret or Account SID/Auth Token)."""
        has_api_key_auth = bool(self.twilio_api_key and self.twilio_api_secret)
        has_auth_token_auth = bool(self.twilio_account_sid and self.twilio_auth_token)

        if not has_api_key_auth and not has_auth_token_auth:
            error_msg = "Twilio credentials missing in .env.local (TWILIO_API_KEY & TWILIO_API_SECRET or TWILIO_ACCOUNT_SID & TWILIO_AUTH_TOKEN)."
            logger.error(error_msg)
            update_outbound_call_status(call_id=call_id, status="FAILED", notes=error_msg)
            return {"success": False, "call_id": call_id, "status": "FAILED", "message": error_msg}

        try:
            from twilio.rest import Client

            if has_auth_token_auth:
                logger.info(f"Authenticating Twilio client using Account SID ({self.twilio_account_sid[:8]}...) and Auth Token")
                client = Client(self.twilio_account_sid, self.twilio_auth_token)
            else:
                if not self.twilio_account_sid or not self.twilio_account_sid.strip() or not self.twilio_account_sid.startswith("AC"):
                    error_msg = "Twilio API Key (SK...) requires your main Twilio Account SID (starts with 'AC...') in TWILIO_ACCOUNT_SID in backend/.env.local."
                    logger.error(error_msg)
                    update_outbound_call_status(call_id=call_id, status="FAILED", notes=error_msg)
                    return {"success": False, "call_id": call_id, "status": "FAILED", "message": error_msg}

                logger.info(f"Authenticating Twilio client using API Key SID ({self.twilio_api_key[:8]}...) and Account SID ({self.twilio_account_sid[:8]}...)")
                client = Client(self.twilio_api_key, self.twilio_api_secret, account_sid=self.twilio_account_sid.strip())

            from_number = self.twilio_phone_number or "+17372324091"
            webhook_url = "https://webhooks.twilio.com/v1/Voice/Template/voice_speech_recognition"
            
            # Try placing call with inline twiml or webhook url fallback for trial accounts
            try:
                twiml_payload = (
                    f'<Response><Say voice="Polly.Aditi" language="hi-IN">'
                    f"नमस्ते {recipient_name} जी, भारत फाइनेंस से फिनसाथी का कॉल कनेक्ट हो रहा है। "
                    f"आपके {scheme_name} की अंतिम तिथि निकट आ रही है।"
                    f"</Say></Response>"
                )
                call = client.calls.create(
                    twiml=twiml_payload,
                    to=phone_number,
                    from_=from_number,
                )
            except Exception as trial_err:
                logger.warning(f"Inline TwiML call failed ({trial_err}), retrying with webhook URL parameter...")
                call = client.calls.create(
                    url=webhook_url,
                    to=phone_number,
                    from_=from_number,
                )

            update_outbound_call_status(
                call_id=call_id,
                status="IN_PROGRESS",
                notes=f"Twilio Call SID: {call.sid}",
            )
            return {
                "success": True,
                "call_id": call_id,
                "status": "IN_PROGRESS",
                "twilio_sid": call.sid,
                "message": f"Twilio outbound call successfully placed to {phone_number}! Call SID: {call.sid}",
            }
        except Exception as e:
            logger.error(f"Failed to place Twilio outbound call: {e}")
            update_outbound_call_status(call_id=call_id, status="FAILED", notes=str(e))
            return {"success": False, "call_id": call_id, "status": "FAILED", "message": str(e)}

    def _dispatch_livekit_sip_call(
        self,
        call_id: str,
        phone_number: str,
        recipient_name: str,
        scheme_name: str,
        deadline_date: str,
    ) -> dict[str, Any]:
        """Dispatch call using LiveKit SIP Participant API."""
        try:
            from livekit import api

            # Clean SIP username/phone from full URI (e.g., sip:youngauraa@sip.linphone.org -> youngauraa)
            clean_sip = phone_number.strip()
            if "sip:" in clean_sip:
                clean_sip = clean_sip.split("sip:")[1]
            if "@" in clean_sip:
                clean_sip = clean_sip.split("@")[0]

            async def _create_sip():
                import json
                lk_api = api.LiveKitAPI(self.livekit_url, self.livekit_api_key, self.livekit_api_secret)
                trunk_id = self.sip_trunk_id or "ST_JSkj8bApCN5p"
                room_name = f"outbound_room_{call_id}"
                logger.info(f"Dispatching LiveKit SIP call & Agent to '{clean_sip}' via Trunk '{trunk_id}'...")

                # 1. Create Room
                try:
                    await lk_api.room.create_room(api.CreateRoomRequest(name=room_name))
                except Exception as r_err:
                    logger.debug(f"Room creation notice: {r_err}")

                # 2. Explicitly dispatch finsaathi agent into room
                agent_name = os.getenv("AGENT_NAME", "finsaathi")
                try:
                    await lk_api.agent_dispatch.create_dispatch(
                        api.CreateAgentDispatchRequest(
                            agent_name=agent_name,
                            room=room_name,
                            metadata=json.dumps({
                                "phone_number": clean_sip,
                                "recipient_name": recipient_name,
                                "scheme_name": scheme_name,
                                "deadline_date": deadline_date,
                            })
                        )
                    )
                    logger.info(f"Agent '{agent_name}' dispatched into room '{room_name}'.")
                except Exception as d_err:
                    logger.warning(f"Agent dispatch notice: {d_err}")

                # 3. Create SIP Participant (dials Linphone app)
                req = api.CreateSIPParticipantRequest(
                    sip_trunk_id=trunk_id,
                    sip_call_to=clean_sip,
                    room_name=room_name,
                    participant_identity=f"sip_participant_{clean_sip}",
                    participant_name=recipient_name,
                )
                res = await lk_api.sip.create_sip_participant(req)
                await lk_api.aclose()
                return res

            loop = asyncio.get_event_loop()
            res = loop.run_until_complete(_create_sip())

            update_outbound_call_status(call_id=call_id, status="IN_PROGRESS", notes=f"SIP Participant ID: {res.participant_id}")
            return {
                "success": True,
                "call_id": call_id,
                "status": "IN_PROGRESS",
                "sip_participant_id": res.participant_id,
                "sip_call_id": res.sip_call_id,
                "message": f"LiveKit SIP call dispatched to '{clean_sip}'! Check your Linphone app for the incoming call ring.",
            }
        except Exception as e:
            logger.error(f"LiveKit SIP outbound call failed: {e}")
            update_outbound_call_status(call_id=call_id, status="FAILED", notes=str(e))
            return {"success": False, "call_id": call_id, "status": "FAILED", "message": str(e)}

    def evaluate_call_outcome(
        self,
        call_id: str,
        outcome: str,
        notes: str = "",
    ) -> dict[str, Any]:
        """Process and record the call outcome (CONNECTED, NO_ANSWER, BUSY, VOICEMAIL, OPTED_OUT),

        applying defined retry rules.
        """
        outcome_upper = outcome.strip().upper()
        now = datetime.now(timezone.utc)
        next_retry_iso = None
        new_status = outcome_upper

        if outcome_upper == "CONNECTED" or outcome_upper == "COMPLETED":
            new_status = "COMPLETED"
            notes = notes or "Call answered and completed successfully."
        elif outcome_upper == "NO_ANSWER":
            # Retry Rule: Retry in 2 hours
            retry_time = now + timedelta(hours=2)
            next_retry_iso = retry_time.isoformat()
            notes = notes or "No answer within 30 seconds. Scheduled retry in 2 hours."
        elif outcome_upper == "BUSY":
            # Retry Rule: Retry in 15 minutes
            retry_time = now + timedelta(minutes=15)
            next_retry_iso = retry_time.isoformat()
            notes = notes or "Line busy. Scheduled retry in 15 minutes."
        elif outcome_upper == "VOICEMAIL":
            # Retry Rule: Left voicemail message; retry in 24 hours
            retry_time = now + timedelta(hours=24)
            next_retry_iso = retry_time.isoformat()
            notes = notes or "Answering machine detected. Left 15-second Falcon TTS voice reminder."
        elif outcome_upper == "OPTED_OUT":
            new_status = "OPTED_OUT"
            notes = notes or "User requested opt-out during call. Number added to DNC register."

        update_outbound_call_status(
            call_id=call_id,
            status=new_status,
            notes=notes,
            next_retry_at=next_retry_iso,
            increment_attempts=True,
        )

        return {
            "call_id": call_id,
            "status": new_status,
            "notes": notes,
            "next_retry_at": next_retry_iso,
        }


# Singleton manager instance
outbound_manager = OutboundCallManager()
