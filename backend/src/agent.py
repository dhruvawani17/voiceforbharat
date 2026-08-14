import asyncio
import json
import logging
import os
from pathlib import Path
from typing import Any

from dotenv import find_dotenv, load_dotenv
from livekit import rtc
from livekit.agents import (
    Agent,
    AgentServer,
    AgentSession,
    JobContext,
    JobProcess,
    cli,
    llm,
    room_io,
    tokenize,
)
from livekit.plugins import deepgram, google, murf, noise_cancellation, openai, silero
from livekit.plugins.turn_detector.multilingual import MultilingualModel

try:
    from database import delete_user_info, get_user_info, init_db, record_call_end, record_call_start, record_call_tool_used, save_user_info
    from prompt import INITIAL_GREETING, OUTBOUND_INITIAL_GREETING, OUTBOUND_SYSTEM_PROMPT, SCHEME_SPECIALIST_SYSTEM_PROMPT, SYSTEM_PROMPT, get_outbound_greeting
    from tools import check_government_scheme, create_human_help_request, fetch_live_financial_rates, record_caller_opt_out
except ImportError:
    from src.database import delete_user_info, get_user_info, init_db, record_call_end, record_call_start, record_call_tool_used, save_user_info
    from src.prompt import INITIAL_GREETING, OUTBOUND_INITIAL_GREETING, OUTBOUND_SYSTEM_PROMPT, SCHEME_SPECIALIST_SYSTEM_PROMPT, SYSTEM_PROMPT, get_outbound_greeting
    from src.tools import check_government_scheme, create_human_help_request, fetch_live_financial_rates, record_caller_opt_out

logger = logging.getLogger("agent")

# Ensure .env.local and .env are reliably loaded regardless of working directory
backend_dir = Path(__file__).parent.parent
env_local = backend_dir / ".env.local"
if env_local.exists():
    load_dotenv(dotenv_path=env_local, override=True)
else:
    load_dotenv(find_dotenv(".env.local"), override=True)
load_dotenv(find_dotenv(".env"))


class Assistant(Agent):
    def __init__(self, room: rtc.Room | None = None, instructions: str = SYSTEM_PROMPT, ctx: JobContext | None = None, call_id: str = "") -> None:
        init_db()
        self.room = room
        self.ctx = ctx
        self.call_id = call_id
        super().__init__(instructions=instructions)

    @llm.function_tool(
        description="Transfer the call to a human colleague when requested."
    )
    async def transfer_to_human(self) -> str:
        """Transfer caller to human customer support line."""
        record_call_tool_used(self.call_id, "transfer_to_human")
        transfer_num = os.getenv("TRANSFER_TO_NUMBER", "+17372324091")
        logger.info(f"Transferring call to human agent at {transfer_num}")
        return json.dumps({"status": "transferring", "transfer_to": transfer_num}, ensure_ascii=False)

    @llm.function_tool(
        description="End call ONLY if an automated voicemail or recorded answering machine greeting explicitly asks to leave a message."
    )
    async def detected_answering_machine(self) -> str:
        """Answering machine detected - log voicemail outcome and end call."""
        record_call_tool_used(self.call_id, "detected_answering_machine")
        logger.info("Answering machine explicitly detected - ending call leg.")
        return json.dumps({"status": "voicemail_detected", "action": "ended"}, ensure_ascii=False)

    @llm.function_tool(
        description="Hang up the call once conversation is finished."
    )
    async def end_call(self) -> str:
        """Gracefully terminate call after goodbye."""
        record_call_tool_used(self.call_id, "end_call", "GENERAL_ENQUIRY_COMPLETED")
        logger.info("Ending call per conversation completion.")
        return json.dumps({"status": "call_ended"}, ensure_ascii=False)

    @llm.function_tool(
        description="Record an opt-out request when the caller asks to stop receiving calls ('opt out', 'stop', 'रद्द करो', 'कॉल्स बंद करो'). Adds caller to Do Not Call register instantly."
    )
    async def record_caller_opt_out(self, identifier: str, reason: str = "User requested opt-out during call") -> str:
        """Register opt-out preference for caller in SQLite database."""
        record_call_tool_used(self.call_id, "record_caller_opt_out", "OPT_OUT_REGISTERED")
        logger.info(f"Opt-out tool executed for caller: '{identifier}'")
        res = record_caller_opt_out(identifier=identifier, reason=reason)
        return json.dumps(res, ensure_ascii=False)

    @llm.function_tool(
        description="Look up a caller's saved record and past interaction facts from the database using their name or user_id."
    )
    async def get_caller_info(self, name_or_id: str) -> str:
        """Look up saved user record and past interaction facts from SQLite database."""
        record_call_tool_used(self.call_id, "get_caller_info", "MEMORY_ACCESSED")
        logger.info(f"Looking up caller info for: '{name_or_id}'")
        record = get_user_info(name_or_id)
        if record:
            logger.info(f"Found record for '{name_or_id}': {record}")
            return json.dumps(record, ensure_ascii=False)
        logger.info(f"No record found for '{name_or_id}'")
        return json.dumps({"found": False, "message": f"No saved memory found for {name_or_id}"}, ensure_ascii=False)

    @llm.function_tool(
        description="Save caller's name, language preference, and facts (schemes checked, eligibility answers) to database ONLY AFTER explicit user consent."
    )
    async def save_caller_info(
        self,
        name: str,
        language_preference: str = "hi",
        schemes_checked: str = "",
        eligibility_answers: str = "",
        user_id: str = "",
    ) -> str:
        """Save or update caller information in SQLite database.
        IMPORTANT: Only invoke this function when the caller has explicitly granted permission to save their data.
        """
        record_call_tool_used(self.call_id, "save_caller_info", "MEMORY_SAVED")
        logger.info(f"Saving caller info for '{name}' with consent.")
        facts: dict[str, Any] = {}
        if schemes_checked:
            facts["schemes_checked"] = schemes_checked
        if eligibility_answers:
            facts["eligibility_answers"] = eligibility_answers

        res = save_user_info(
            name=name,
            language_preference=language_preference,
            facts=facts,
            user_id=user_id,
        )
        return json.dumps({"success": True, "saved_record": res}, ensure_ascii=False)

    @llm.function_tool(
        description="Wipe/delete a caller's saved record from the database ('forget me')."
    )
    async def forget_caller_info(self, name_or_id: str) -> str:
        """Delete caller record from SQLite database upon user request."""
        record_call_tool_used(self.call_id, "forget_caller_info")
        logger.info(f"Deleting caller record for: '{name_or_id}'")
        success = delete_user_info(name_or_id)
        if success:
            return json.dumps({"success": True, "message": f"Record for {name_or_id} has been wiped successfully."}, ensure_ascii=False)
        return json.dumps({"success": False, "message": f"No record found for {name_or_id} to delete."}, ensure_ascii=False)

    @llm.function_tool(
        description="Fetch real-time, live financial interest rates (FD rates, loan rates, RBI repo rate) from live internet market data API. Call this whenever the user asks for current interest rates, FD rates, personal/home/Mudra loan rates, or live market updates. Automatically handles network timeouts gracefully."
    )
    async def fetch_live_financial_rates(
        self,
        rate_type: str = "all",
        category: str = "general",
        district: str = "",
        simulate_offline: bool = False,
    ) -> str:
        """Fetch live financial rates from open market API with date timestamp. Broadcasts visual rate card payload to UI."""
        record_call_tool_used(self.call_id, "fetch_live_financial_rates", "RATES_INFO_PROVIDED")
        logger.info(f"Tool invoked: fetch_live_financial_rates (rate_type={rate_type}, category={category}, offline={simulate_offline})")
        res = await fetch_live_financial_rates(
            rate_type=rate_type,
            category=category,
            district=district,
            simulate_offline=simulate_offline,
        )

        # Broadcast visual UI payload to LiveKit frontend if room is active
        if self.room and self.room.local_participant:
            try:
                payload_json = json.dumps({"type": "FINANCIAL_RATES", "data": res.get("ui_payload", {})})
                await self.room.local_participant.publish_data(payload_json, topic="domain_data")
                logger.info("Broadcasted live financial rates UI payload to LiveKit room.")
            except Exception as e:
                logger.warning(f"Could not publish UI data packet: {e}")

        return json.dumps(res, ensure_ascii=False)

    @llm.function_tool(
        description="Check caller eligibility, loan amounts, and document checklist for Indian Government financial schemes (PM Mudra Loan, PM Kisan, Atal Pension Yojana, Sukanya Samriddhi, SCSS). Can automatically chain caller profile facts from saved database memory."
    )
    async def check_scheme_eligibility(
        self,
        scheme_name: str,
        user_name_or_id: str = "",
        age: int = 0,
        occupation: str = "",
        income: float = 0.0,
        district: str = "",
    ) -> str:
        """Check government scheme eligibility with optional memory tool chaining."""
        record_call_tool_used(self.call_id, "check_scheme_eligibility", "SCHEME_CHECK_COMPLETED")
        logger.info(f"Tool invoked: check_scheme_eligibility for '{scheme_name}' (user={user_name_or_id})")
        res = check_government_scheme(
            scheme_name=scheme_name,
            user_name_or_id=user_name_or_id,
            age=age,
            occupation=occupation,
            income=income,
            district=district,
        )

        # Broadcast visual UI payload to LiveKit frontend if room is active
        if self.room and self.room.local_participant:
            try:
                payload_json = json.dumps({"type": "SCHEME_ELIGIBILITY", "data": res.get("ui_payload", {})})
                await self.room.local_participant.publish_data(payload_json, topic="domain_data")
                logger.info("Broadcasted scheme eligibility UI payload to LiveKit room.")
            except Exception as e:
                logger.warning(f"Could not publish UI data packet: {e}")

        return json.dumps(res, ensure_ascii=False)

    @llm.function_tool(
        description="Create a human help escalation request when a caller query requires human manager assistance (e.g. fraud/disputes or high-value loans > ₹10 Lakhs). STRICTLY REQUIRES EXPLICIT USER PERMISSION FIRST."
    )
    async def create_escalation(
        self,
        caller_name: str,
        contact_number: str,
        category: str,
        issue_summary: str,
        actions_checked: str = "",
        urgency: str = "Medium",
        language: str = "hi",
        follow_up_method: str = "Phone Call",
        user_permission_granted: bool = True,
    ) -> str:
        """Create or update a human help request with PII scrubbing and broadcast to UI."""
        record_call_tool_used(self.call_id, "create_escalation", "ESCALATION_CREATED")
        logger.info(f"Tool invoked: create_escalation for '{caller_name}' (permission={user_permission_granted})")
        res = await create_human_help_request(
            caller_name=caller_name,
            contact_number=contact_number,
            category=category,
            issue_summary=issue_summary,
            actions_checked=actions_checked,
            urgency=urgency,
            language=language,
            follow_up_method=follow_up_method,
            user_permission_granted=user_permission_granted,
        )

        # Broadcast visual UI payload to LiveKit frontend if room is active
        if self.room and self.room.local_participant and res.get("success"):
            try:
                payload_json = json.dumps({"type": "HUMAN_ESCALATION", "data": res.get("ui_payload", {})})
                await self.room.local_participant.publish_data(payload_json, topic="domain_data")
                logger.info("Broadcasted human escalation UI payload to LiveKit room.")
            except Exception as e:
                logger.warning(f"Could not publish UI escalation data packet: {e}")

        return json.dumps(res, ensure_ascii=False)

    def _get_room(self) -> rtc.Room | None:
        """Helper to get active LiveKit room instance."""
        return self.room or (self.ctx.room if self.ctx else None)

    @llm.function_tool(
        description="Transfer the conversation to Yojana Saathi, our dedicated Government Scheme Specialist agent, whenever the caller asks specific or detailed questions about government schemes (PM Mudra loan, PM Kisan, APY, Sukanya Samriddhi, SCSS, eligibility calculations, or document checklists)."
    )
    async def transfer_to_scheme_specialist(
        self, reason: str = "Caller requested government scheme details"
    ) -> str:
        """Hand off caller to SchemeSpecialistAgent (Yojana Saathi)."""
        record_call_tool_used(self.call_id, "transfer_to_scheme_specialist", "HANDOFF_TO_SCHEME_SPECIALIST")
        logger.info(f"Handing off conversation to SchemeSpecialistAgent. Reason: '{reason}'")

        room = self._get_room()
        if room and room.local_participant:
            try:
                payload_json = json.dumps({
                    "type": "AGENT_HANDOFF",
                    "data": {
                        "active_agent": "Yojana Saathi",
                        "role": "Government Scheme Specialist",
                        "handover_reason": reason or "User requested government scheme guidance",
                        "timestamp": "Now"
                    }
                })
                await room.local_participant.publish_data(payload_json, topic="domain_data")
                logger.info("Broadcasted AGENT_HANDOFF UI payload to LiveKit room.")
            except Exception as e:
                logger.warning(f"Could not publish handoff UI data packet: {e}")


        specialist = SchemeSpecialistAgent(room=self.room, ctx=self.ctx, call_id=self.call_id)
        try:
            if self.session:
                self.session.update_agent(specialist)
        except Exception:
            logger.debug("No active session activity context to update in test environment.")

        return json.dumps({

            "status": "handed_off",
            "specialist_name": "Yojana Saathi",
            "role": "Government Scheme Specialist",
            "message": "Handed off conversation to Government Scheme Specialist Yojana Saathi."
        }, ensure_ascii=False)


class SchemeSpecialistAgent(Agent):
    """Specialist agent focused exclusively on Government Financial Schemes (Yojana Saathi)."""

    def __init__(
        self,
        room: rtc.Room | None = None,
        instructions: str = SCHEME_SPECIALIST_SYSTEM_PROMPT,
        ctx: JobContext | None = None,
        call_id: str = "",
    ) -> None:
        self.room = room
        self.ctx = ctx
        self.call_id = call_id
        super().__init__(instructions=instructions)

    def _get_room(self) -> rtc.Room | None:
        """Helper to get active LiveKit room instance."""
        return self.room or (self.ctx.room if self.ctx else None)

    async def on_enter(self) -> None:
        """Invoked automatically when session transfers to SchemeSpecialistAgent."""
        logger.info("SchemeSpecialistAgent (Yojana Saathi) entered active session.")
        room = self._get_room()
        if room and room.local_participant:
            try:
                payload_json = json.dumps({
                    "type": "AGENT_HANDOFF",
                    "data": {
                        "active_agent": "Yojana Saathi",
                        "role": "Government Scheme Specialist",
                        "handover_reason": "Specialist agent active and ready",
                        "timestamp": "Now"
                    }
                })
                await room.local_participant.publish_data(payload_json, topic="domain_data")
            except Exception as e:
                logger.warning(f"Could not publish handoff UI packet on_enter: {e}")

    @llm.function_tool(
        description="Check caller eligibility, loan amounts, and document checklist for Indian Government financial schemes (PM Mudra Loan, PM Kisan, Atal Pension Yojana, Sukanya Samriddhi, SCSS)."
    )
    async def check_scheme_eligibility(
        self,
        scheme_name: str,
        user_name_or_id: str = "",
        age: int = 0,
        occupation: str = "",
        income: float = 0.0,
        district: str = "",
    ) -> str:
        """Check government scheme eligibility with optional memory tool chaining."""
        record_call_tool_used(self.call_id, "check_scheme_eligibility", "SCHEME_CHECK_COMPLETED")
        logger.info(f"[Specialist] check_scheme_eligibility for '{scheme_name}' (user={user_name_or_id})")
        res = check_government_scheme(
            scheme_name=scheme_name,
            user_name_or_id=user_name_or_id,
            age=age,
            occupation=occupation,
            income=income,
            district=district,
        )

        room = self._get_room()
        if room and room.local_participant:
            try:
                payload_json = json.dumps({"type": "SCHEME_ELIGIBILITY", "data": res.get("ui_payload", {})})
                await room.local_participant.publish_data(payload_json, topic="domain_data")
                logger.info("Broadcasted scheme eligibility UI payload from specialist.")
            except Exception as e:
                logger.warning(f"Could not publish UI data packet: {e}")

        return json.dumps(res, ensure_ascii=False)

    @llm.function_tool(
        description="Transfer conversation back to FinSaathi Main Advisor when caller asks general banking questions, commercial FD rates, or general inquiries not related to government schemes."
    )
    async def transfer_to_main_agent(
        self, reason: str = "User asked for general banking rates"
    ) -> str:
        """Hand back caller to Assistant (FinSaathi Main Advisor)."""
        record_call_tool_used(self.call_id, "transfer_to_main_agent", "HANDOFF_TO_MAIN_AGENT")
        logger.info(f"Handing back conversation to Assistant. Reason: '{reason}'")

        room = self._get_room()
        if room and room.local_participant:
            try:
                payload_json = json.dumps({
                    "type": "AGENT_HANDOFF",
                    "data": {
                        "active_agent": "FinSaathi Main Advisor",
                        "role": "Main Financial Assistant",
                        "handover_reason": reason or "Returned to main advisor for general financial queries",
                        "timestamp": "Now"
                    }
                })
                await room.local_participant.publish_data(payload_json, topic="domain_data")
            except Exception as e:
                logger.warning(f"Could not publish return handoff UI data packet: {e}")


        main_agent = Assistant(room=self.room, instructions=SYSTEM_PROMPT, ctx=self.ctx, call_id=self.call_id)
        try:
            if self.session:
                self.session.update_agent(main_agent)
        except Exception:
            logger.debug("No active session activity context to update in test environment.")

        return json.dumps({

            "status": "handed_off",
            "specialist_name": "FinSaathi Main Advisor",
            "role": "Main Financial Assistant",
            "message": "Returned session to FinSaathi Main Advisor."
        }, ensure_ascii=False)

    @llm.function_tool(
        description="Look up a caller's saved record and past interaction facts from database."
    )
    async def get_caller_info(self, name_or_id: str) -> str:
        """Look up saved user record from SQLite database."""
        record_call_tool_used(self.call_id, "get_caller_info", "MEMORY_ACCESSED")
        record = get_user_info(name_or_id)
        if record:
            return json.dumps(record, ensure_ascii=False)
        return json.dumps({"found": False, "message": f"No saved memory found for {name_or_id}"}, ensure_ascii=False)

    @llm.function_tool(
        description="Save caller scheme preferences and profile facts to database ONLY AFTER explicit user consent."
    )
    async def save_caller_info(
        self,
        name: str,
        language_preference: str = "hi",
        schemes_checked: str = "",
        eligibility_answers: str = "",
        user_id: str = "",
    ) -> str:
        """Save or update caller information in SQLite database after consent."""
        record_call_tool_used(self.call_id, "save_caller_info", "MEMORY_SAVED")
        facts: dict[str, Any] = {}
        if schemes_checked:
            facts["schemes_checked"] = schemes_checked
        if eligibility_answers:
            facts["eligibility_answers"] = eligibility_answers

        res = save_user_info(
            name=name,
            language_preference=language_preference,
            facts=facts,
            user_id=user_id,
        )
        return json.dumps({"success": True, "saved_record": res}, ensure_ascii=False)

    @llm.function_tool(
        description="End call ONLY once government scheme consultation is finished."
    )
    async def end_call(self) -> str:
        """Gracefully terminate call after goodbye."""
        record_call_tool_used(self.call_id, "end_call", "SPECIALIST_ENQUIRY_COMPLETED")
        logger.info("Ending call per specialist conversation completion.")
        return json.dumps({"status": "call_ended"}, ensure_ascii=False)


server = AgentServer()



def prewarm(proc: JobProcess):
    proc.userdata["vad"] = silero.VAD.load()


server.setup_fnc = prewarm

agent_name = os.getenv("AGENT_NAME", "finsaathi")


@server.rtc_session(agent_name=agent_name)
async def my_agent(ctx: JobContext):
    # Logging setup
    ctx.log_context_fields = {
        "room": ctx.room.name,
    }

    # Configure LLM: NVIDIA NIM as dedicated primary LLM if configured
    nvidia_key = os.getenv("NVIDIA_API_KEY") or os.getenv("NVIDEA_API_KEY")
    if nvidia_key and nvidia_key.strip():
        nvidia_model = os.getenv("NVIDIA_MODEL", "meta/llama-3.1-8b-instruct")
        logger.info(f"Using NVIDIA NIM as dedicated primary LLM ({nvidia_model})")
        llm_service = openai.LLM(
            base_url="https://integrate.api.nvidia.com/v1",
            api_key=nvidia_key.strip(),
            model=nvidia_model,
        )
    else:
        llm_instances = []
        groq_key = os.getenv("GROQ_API_KEY")
        if groq_key and groq_key.strip():
            groq_model = os.getenv("GROQ_MODEL", "llama-3.3-70b-versatile")
            logger.info(f"Using Groq LLM ({groq_model})")
            llm_instances.append(
                openai.LLM(
                    base_url="https://api.groq.com/openai/v1",
                    api_key=groq_key.strip(),
                    model=groq_model,
                )
            )

        openai_key = os.getenv("OPENAI_API_KEY")
        if openai_key and openai_key.strip() and not openai_key.startswith("your_"):
            logger.info("Using OpenAI LLM (gpt-4o-mini)")
            llm_instances.append(openai.LLM(model="gpt-4o-mini", api_key=openai_key.strip()))

        google_keys = [os.getenv("GOOGLE_API_KEY"), os.getenv("GOOGLE_FALLBACK_API_KEY")]
        gemini_model = os.getenv("GOOGLE_MODEL", "gemini-1.5-flash")
        for k in google_keys:
            if k and k.strip():
                logger.info(f"Using Google Gemini LLM ({gemini_model})")
                llm_instances.append(google.LLM(model=gemini_model, api_key=k.strip()))
                break

        if not llm_instances:
            llm_service = google.LLM(model=gemini_model)
        elif len(llm_instances) == 1:
            llm_service = llm_instances[0]
        else:
            logger.info(f"Configured LLM FallbackAdapter with {len(llm_instances)} active LLM provider(s).")
            llm_service = llm.FallbackAdapter(llm_instances, attempt_timeout=15.0)

    # Set up a voice AI pipeline using Murf Falcon, Gemini/NVIDIA, Deepgram, and the LiveKit turn detector
    session = AgentSession(
        stt=deepgram.STT(model="nova-2", language="hi"),
        llm=llm_service,
        tts=murf.TTS(
            voice="Anusha",
            locale="en-IN",
            style="Conversation",
            tokenizer=tokenize.basic.SentenceTokenizer(min_sentence_len=2),
            text_pacing=True,
        ),
        turn_detection=MultilingualModel(),
        vad=ctx.proc.userdata["vad"],
        preemptive_generation=True,
    )

    # Detect if room is created for an outbound call session
    is_outbound = ctx.room.name.startswith("outbound") or "outbound" in (ctx.room.metadata or "")
    if is_outbound:
        logger.info(f"Session room '{ctx.room.name}' identified as OUTBOUND call session.")
        active_prompt = OUTBOUND_SYSTEM_PROMPT
        active_greeting = OUTBOUND_INITIAL_GREETING
    else:
        active_prompt = SYSTEM_PROMPT
        active_greeting = INITIAL_GREETING

    # Day 8: Call Analytics tracking
    import time
    call_id = f"call_{ctx.room.name}_{int(time.time())}"
    
    if is_outbound:
        channel = "Outbound"
    elif ctx.room.name.startswith("sip") or "sip" in (ctx.room.metadata or "").lower():
        channel = "SIP"
    else:
        channel = "Browser"

    caller_id = "Browser Caller"
    record_call_start(call_id=call_id, room_name=ctx.room.name, channel=channel, caller_id=caller_id)

    try:
        # Connect to room and start voice session
        await ctx.connect()
        await session.start(
            agent=Assistant(room=ctx.room, instructions=active_prompt, ctx=ctx, call_id=call_id),
            room=ctx.room,
            room_options=room_io.RoomOptions(
                audio_input=room_io.AudioInputOptions(
                    noise_cancellation=lambda params: (
                        noise_cancellation.BVCTelephony()
                        if params.participant.kind == rtc.ParticipantKind.PARTICIPANT_KIND_SIP
                        else noise_cancellation.BVC()
                    ),
                ),
            ),
        )

        # Now that AgentSession is running, speak greeting out loud via Murf Falcon TTS
        logger.info(f"Speaking initial greeting: '{active_greeting}'")
        await session.say(active_greeting, allow_interruptions=True)
    finally:
        logger.info(f"Finalizing call analytics for session call_id: '{call_id}'")
        record_call_end(call_id=call_id)


if __name__ == "__main__":
    cli.run_app(server)
