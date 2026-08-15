# Building FinSaathi & Yojana Saathi: A 10-Day Journey to an Intelligent Indian Voice AI Agent with Murf Falcon & LiveKit

*Built during the 10 Days of Voice Agents — #VoiceForBharat Edition by Murf AI*

---

## 🌟 Introduction & The Mission: Why Voice for Bharat?

Across India, over 1.4 billion citizens manage their daily lives, livelihoods, and financial goals in a rich tapestry of languages and dialects. However, navigating financial services—understanding Fixed Deposit (FD) interest rates, calculating PM MUDRA loan eligibility, or filling out government welfare forms—remains daunting. Written portals, complex jargon, and digital forms create friction, especially for rural citizens, small business owners, and senior citizens.

**Voice changes everything.** A phone call or voice interface removes digital literacy barriers, allowing anyone to ask a question naturally in Devanagari Hindi or English and receive an immediate, natural spoken response.

Over the past 10 days, during the **#VoiceForBharat** challenge, I built **FinSaathi** (and its specialist counterpart, **Yojana Saathi**)—a production-grade, full-stack voice AI agent ecosystem. FinSaathi delivers real-time financial rate lookups, government scheme eligibility checks, persistent caller memory, human escalation safety nets, outbound PSTN calling, call analytics, and seamless specialist handoffs—all powered by **Murf Falcon TTS** for lightning-fast Indian voice synthesis.

---

## 🏗️ How the System Works: High-Level Architecture

The voice agent is built on a streaming, low-latency WebRTC and SIP architecture using **LiveKit Agents**. Here is how audio and data flow through the system:

```mermaid
flowchart TD
    subgraph Client ["Client Layer"]
        A["🎙️ User (Web UI / Phone Call via Twilio PSTN)"]
    end

    subgraph Transport ["Real-time Transport & Audio Pipeline"]
        B["⚡ LiveKit WebRTC / SIP Gateway"]
        C["🗣️ STT: Deepgram Nova-3 (Multilingual / Hindi / English)"]
        D["🧠 LLM: Gemini 2.5 / OpenAI GPT-4o"]
        E["🔊 TTS: Murf Falcon (55ms Latency, Indian Voice)"]
    end

    subgraph Data ["Backend Tools & Data Layer"]
        F[("💾 SQLite Database (Caller Memory & Opt-Out DNC)")]
        G["🌐 Open Exchange / Live Financial APIs"]
        H["📋 Scheme Eligibility Engine"]
        I["🚨 Human Escalation & Supervisor Dashboard"]
        J["📊 Call Analytics & LiveKit Session Tracker"]
    end

    A <-->|Real-time Audio Stream| B
    B -->|User Audio| C
    C -->|Transcribed Text| D
    D -->|Tool Call Execution| F & G & H & I
    D -->|Response Tokens| E
    E -->|Audio Packets| B
    D -.->|UI Push via Data Channel| A
    B -.->|Session Telemetry| J
```

### Core Stack Components:
1. **Speech-to-Text (STT):** Deepgram Nova-3 (sub-200ms transcription with Hindi & code-mixed support).
2. **Brain (LLM):** Google Gemini 2.5 / OpenAI GPT-4o via LiveKit Agents framework.
3. **Text-to-Speech (TTS):** **Murf Falcon** (`livekit-murf`) — delivers ultra-realistic Indian accent voice synthesis with a **55ms model latency** and **130ms time-to-first-audio**.
4. **Real-time Transport:** LiveKit WebRTC & LiveKit SIP Gateway (for PSTN phone calls).
5. **Frontend:** Next.js 14, Tailwind CSS, TypeScript, and LiveKit Components with dynamic HUD state indicators.

---

## ✨ Key Features Built Over 10 Days

Here is a look at the capabilities engineered into **FinSaathi**:

### 1. Ultra-Low Latency Indian Voice Powered by Murf Falcon ⚡
- **Why Murf Falcon?** High latency ruins voice conversations. Murf Falcon delivers audio in ~130ms, making turn-taking feel completely natural.
- **Native Devanagari Hindi Rule:** To ensure pristine Indian accent pronunciation without robotic distortion, FinSaathi is configured to output Hindi strictly in native Devanagari script (e.g., `"नमस्ते! मैं भारत फाइनेंस से फिनसाथी बोल रही हूँ।"`), avoiding romanized Hinglish spelling pitfalls.

### 2. Guardrails & Safety First 🛡️
- **PII & Credentials Protection:** FinSaathi strictly refuses to ask for or record sensitive financial credentials such as ATM PINs, UPI PINs, CVVs, or full account numbers.
- **Explicit Consent Guardrails:** Before saving any caller profile information (`save_caller_info`) or logging human escalation tickets (`create_human_help_request`), the agent asks for explicit verbal permission from the user.

### 3. Persistent SQLite Memory & Contextual User Recognition 🧠
- Returning callers are greeted by name (*"नमस्ते रमेश जी! आपका फिर से स्वागत है।"*).
- The agent remembers past context (such as occupation, district, or previously calculated scheme eligibility), allowing tool calls to automatically chain context without re-asking questions.

### 4. Real-time Live Financial Rates & Spoken Graceful Fallbacks 📈
- FinSaathi executes `fetch_live_financial_rates` to retrieve live benchmark FD, savings, and loan interest rates.
- **Graceful Spoken Fallback:** If the external API times out (3.5s timeout) or network fails, the backend catches the error and returns baseline rates (`is_live: false`), prompting the agent to state out loud: *"माफ़ कीजिये, अभी लाइव रेट सर्वर से संपर्क नहीं हो पा रहा है। अंतिम उपलब्ध baseline दर के अनुसार..."* instead of going silent.

### 5. Real-Time UI Rate Cards (Glassmorphic HUD Push) 💻
- Beyond audio, FinSaathi pushes structured JSON payloads (`FINANCIAL_RATES` and `SCHEME_ELIGIBILITY`) over the LiveKit room data channel.
- The Next.js frontend catches these events in real time and animates a glassmorphic `LiveRateCard` visual component on the user's screen while the agent speaks.

### 6. Outbound Phone Calling & Instant DNC Opt-Out Register 📞
- Powered by LiveKit SIP and Twilio PSTN, FinSaathi can make proactive outbound calls for scheme deadline reminders.
- **Regulatory Outbound Rule:** Obeying privacy guidelines, every outbound call follows the **Who + Why + How to Stop** pattern (*"Hello, I am FinSaathi from Bharat Finance calling about your PM Mudra application deadline. You can say 'Stop' or 'Opt out' at any time."*).
- If the user says "opt out", the `record_caller_opt_out` function immediately registers their number into an SQLite Do Not Call (DNC) database, terminating the call gracefully.

### 7. Human Escalation & Supervisor Dashboard 🚨
- When fraud, theft, payment disputes, or high-value loan requests (> ₹10 Lakhs) are detected, FinSaathi recognizes that automated resolution should stop.
- After obtaining caller consent, it executes `create_human_help_request`, generates a tracking reference (e.g. `ESC-2026-X8F9`), scrubs any inadvertent PII, and streams the ticket to a dedicated Supervisor React Dashboard.

### 8. Real-Time Call Analytics Dashboard 📊
- Day 8 brought a full call analytics suite. Every call session logs start time, duration, user sentiment, tools triggered, and call summary into SQLite.
- The dashboard tracks total call volume, average call duration, tool execution frequency, and resolution success rates.

### 9. Dual-Agent Handoff: FinSaathi ↔ Yojana Saathi 🤝
- **Architectural Specialist Handoff:** For general banking and interest rates, FinSaathi handles the call. When a user asks detailed questions about Indian government welfare schemes (PM Mudra Loan slabs, PM Kisan, Atal Pension Yojana), FinSaathi announces the transition (*"मैं आपको हमारे सरकारी योजना विशेषज्ञ, योजना साथी से जोड़ रही हूँ।"*) and transfers control seamlessly inside the same LiveKit room to **Yojana Saathi**.
- If the caller shifts back to general banking, Yojana Saathi transfers control back to FinSaathi!

---

## 🛠️ Code Deep-Dive: Agent Handoff & Tool Chaining

Here is how specialist handoffs and tool execution are structured in `backend/src/agent.py`:

```python
# LiveKit Agent Function Tool Definition
@llm.function_tool(
    description="Transfer the caller to Yojana Saathi, the Government Schemes Specialist agent."
)
async def transfer_to_scheme_specialist(self) -> str:
    """Seamlessly transfer conversation context to specialist agent."""
    record_call_tool_used(self.call_id, "transfer_to_scheme_specialist", "HANDOFF_YOJANA_SAATHI")
    logger.info("Executing handoff to Yojana Saathi specialist.")
    
    # Update active prompt context to Specialist mode
    self.update_instructions(SCHEME_SPECIALIST_SYSTEM_PROMPT)
    
    return json.dumps({
        "status": "transferred",
        "agent": "Yojana Saathi",
        "message": "Connected to Yojana Saathi specialist."
    }, ensure_ascii=False)
```

---

## 💡 Key Challenges & Lessons Learned

1. **The Hinglish Pronunciation Trap:**
   - *Problem:* Feeding romanized Hinglish (e.g., `"Namaste Ramesh ji, aapka swagat hai"`) into TTS engines often resulted in awkward, distorted English-accented audio.
   - *Solution:* Enforced Devanagari script output in the LLM prompt for Hindi (`"नमस्ते रमेश जी, आपका स्वागत है"`). Murf Falcon reads native Devanagari flawlessly with natural Indian cadence and pitch modulation.

2. **Handling External API Latency:**
   - *Problem:* When fetching live market rates over HTTP, slow API responses caused silent gaps in audio, making callers think the agent had disconnected.
   - *Solution:* Added strict 3.5-second timeouts on tool calls coupled with pre-baked spoken fallback strings so the agent immediately communicates status to the user.

3. **Consent & Privacy Compliance:**
   - *Problem:* LLMs tend to automatically save data or trigger tools whenever parameters are mentioned in conversation.
   - *Solution:* Structured system prompts with explicit execution guardrails—forcing the agent to ask *"May I have your permission to save this?"* before writing to SQLite or dispatching human tickets.

---

## 🚀 How to Build & Run FinSaathi Yourself

Want to test FinSaathi or use it as a starter for your own voice AI agent? Follow these steps:

### Prerequisites:
- Python 3.10+ and [`uv`](https://docs.astral.sh/uv/)
- Node.js 18+ and `pnpm`
- Free accounts on [LiveKit Cloud](https://cloud.livekit.io/), [Murf AI](https://murf.ai/api/docs), and [Deepgram](https://deepgram.com)

### 1. Clone the Repository
```bash
git clone https://github.com/dhruvawani17/voiceforbharat.git
cd voiceforbharat/murf-livekit-starter
```

### 2. Configure Environment Variables
Create `.env.local` in `backend/` and `frontend/`:
```env
LIVEKIT_URL=wss://your-project.livekit.cloud
LIVEKIT_API_KEY=your_livekit_key
LIVEKIT_API_SECRET=your_livekit_secret
MURF_API_KEY=your_murf_api_key
DEEPGRAM_API_KEY=your_deepgram_api_key
GOOGLE_API_KEY=your_gemini_api_key
```

### 3. Run the Backend Agent
```bash
cd backend
uv sync
uv run python src/agent.py download-files
uv run python src/agent.py dev
```

### 4. Run the Next.js Frontend
```bash
cd frontend
pnpm install
pnpm dev
```
Open **`http://localhost:3000`**, click **Start talking**, allow microphone access, and start conversing with FinSaathi!

---

## 🔮 What's Next?
- Multi-dialect audio support (Kannada, Tamil, Marathi, Bengali) powered by Murf Falcon's expanding language catalog.
- Offline-first local LLM integration for ultra-low latency deployed on edge devices in rural banking kiosks.

---

## 🔗 Links & Resources
- **GitHub Repository:** [github.com/dhruvawani17/voiceforbharat](https://github.com/dhruvawani17/voiceforbharat.git)
- **Murf Falcon Documentation:** [murf.ai/api/docs/text-to-speech-models/falcon-2](https://murf.ai/api/docs/text-to-speech-models/falcon-2)
- **LiveKit Agents Framework:** [docs.livekit.io/agents](https://docs.livekit.io/agents/)

---

*Thank you to **Murf AI** for hosting the **#VoiceForBharat** 10 Days of Voice Agents challenge!*
