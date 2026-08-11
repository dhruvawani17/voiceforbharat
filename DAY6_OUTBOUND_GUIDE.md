# Day 6 – Make Outbound Calls: FinSaathi Complete Implementation & Submission Guide

This document provides a comprehensive walkthrough for **Day 6 – Make Outbound Calls** of the **10 Days of Voice Agents** challenge.

---

## 🎯 Step 1: Outbound Use Case

- **Track**: Financial Services
- **Agent Name**: FinSaathi (AI Voice Assistant for Bharat Finance Solutions)
- **Use Case**: **PM Mudra Loan & Financial Scheme Deadline Reminder**
- **Scenario**: FinSaathi places proactive outbound voice calls to citizens (e.g. Ramesh Kumar) who were previously flagged as pre-eligible for government financial schemes (PM Mudra Loan, APY Pension, PM Kisan). FinSaathi reminds them of the approaching submission deadline (e.g. this Friday), answers documentation queries, and provides an immediate opt-out mechanism.

---

## 📞 Step 2 & 3: Telephony & Outbound Service Integration

FinSaathi supports multi-channel outbound dialing:

1. **Twilio PSTN Integration**: Place real voice calls to cell phones using Twilio REST API (`TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_PHONE_NUMBER`).
2. **LiveKit SIP / Linphone Integration**: Connect outbound sessions via LiveKit SIP Outbound Trunks (`CreateSIPParticipantRequest`).
3. **Interactive Web & CLI Dispatcher**:
   - Command-Line Trigger:
     ```bash
     python scripts/make_outbound_call.py --phone "+919876543210" --name "Ramesh Kumar" --scheme "PM Mudra Loan" --deadline "Friday"
     ```
   - Interactive Web UI: Click **Initiate Outbound Call** on the frontend dashboard to trigger an immediate call session!

---

## 📢 Step 4: Mandatory Outbound Opening Rules

Because outbound calls are unsolicited, FinSaathi adheres strictly to Step 4 rules:

> [!IMPORTANT]
> **FinSaathi Opening Script (First 2 Sentences)**:
> 
> **Hindi (Devanagari)**:
> *"नमस्ते रमेश जी! मैं भारत फाइनेंस से फिनसाथी बोल रही हूँ। आपके पीएम मुद्रा लोन आवेदन पत्र को जमा करने की अंतिम तिथि शुक्रवार को समाप्त हो रही है। यदि आप ऐसी सूचनात्मक कॉल्स प्राप्त नहीं करना चाहते हैं, तो आप किसी भी समय मुझसे 'स्टॉप' या 'ऑप्ट OUT' कह सकते हैं।"*
> 
> **English**:
> *"Hello Ramesh! This is FinSaathi calling from Bharat Finance. I am calling to inform you that your PM Mudra Loan application deadline is approaching on Friday. If you wish to stop receiving these outbound notifications, you can say 'opt out' or 'stop' at any time."*

### Breakdown of Compliance:
1. **Who's calling**: *"मैं भारत फाइनेंस से फिनसाथी बोल रही हूँ"* (FinSaathi from Bharat Finance)
2. **Why**: *"आपके पीएम मुद्रा लोन आवेदन पत्र की अंतिम तिथि शुक्रवार को समाप्त हो रही है"* (PM Mudra Loan deadline approaching on Friday)
3. **How to make it stop**: *"यदि आप ऐसी कॉल्स नहीं चाहते हैं, तो 'स्टॉप' या 'ऑप्ट आउट' कह सकते हैं"* (Say 'opt out' or 'stop' anytime)

---

## ⚙️ Advanced Outcome Handling & Retry Policy Matrix

FinSaathi tracks every outbound call in SQLite (`data/caller_memory.db`) with 5 defined outcomes and automated retry rules:

| Call Outcome | Action Taken | Retry Policy | Status Recorded |
| :--- | :--- | :--- | :--- |
| **CONNECTED** | User picked up, call completed | No retry needed | `COMPLETED` |
| **NO_ANSWER** | No answer within 30 seconds | Retry scheduled in **2 Hours** (Max 3 retries) | `NO_ANSWER` |
| **BUSY** | Phone line busy / engaged | Retry scheduled in **15 Minutes** | `BUSY` |
| **VOICEMAIL** | Answering machine detected | Left 15s Murf Falcon TTS voice reminder | `VOICEMAIL` |
| **OPTED_OUT** | User said "opt out" or "stop" | Added to **Do Not Call (DNC)** list instantly | `OPTED_OUT` |

---

## 🎬 Step 5, 6 & 7: Recording & LinkedIn Submission Package

### Video Recording Checklist (Step 5)
1. Record a short screen/phone recording (15–45 seconds).
2. Show the call ringing and FinSaathi delivering the opening script: Who + Why + How to stop.
3. Show the interactive response when you ask about documents or say "Opt out".

### Ready-to-Post LinkedIn Copy (Step 6)

```markdown
🚀 Day 6 of 10 Days of Voice Agents: Making Outbound Calls with FinSaathi AI! 📞🇮🇳

Yesterday, our AI voice assistant waited for incoming browser calls. Today, it’s proactively taking action!

For Day 6, I built an Outbound Calling Engine for FinSaathi — our voice assistant for Bharat Finance Solutions (Financial Services track).

Key Highlights of Today's Outbound Agent:
🔹 Proactive Use Case: Automatically calling pre-eligible citizens to remind them of approaching PM Mudra Loan & financial scheme deadlines before they lapse.
🔹 Compliant Opening Protocol: In the very first 2 sentences, FinSaathi clearly identifies WHO is calling, WHY, and HOW TO OPT OUT ("say 'opt out' or 'stop' anytime").
🔹 Powered by Murf Falcon: Lightning-fast Hindi & English text-to-speech with natural Indian cadence using the fastest TTS API on the market — Murf Falcon! ⚡️
🔹 Outcome & Retry Engine: Built-in handling for No Answer, Line Busy (15-min retry), Voicemail detection, and instant speech-based Do-Not-Call (DNC) registration in SQLite.

Watch the video below to see FinSaathi place an outbound call and handle citizen queries in real time!

Built as part of the #10DaysOfVoiceAgents challenge by @Murf AI.

#VoiceForBharat #MurfAI #VoiceAI #LiveKit #Twilio #FinTech #IndiaAI #MurfFalcon
```

---

## 🚀 How to Run the Outbound System Locally

1. **Start the Agent Server**:
   ```bash
   cd backend
   uv run python src/agent.py dev
   ```

2. **Start the Next.js Frontend**:
   ```bash
   cd frontend
   pnpm dev
   ```

3. **Test CLI Outbound Call**:
   ```bash
   cd backend
   uv run python scripts/make_outbound_call.py --phone "+919876543210" --name "Ramesh Kumar" --scheme "PM Mudra Loan" --deadline "Friday"
   ```

4. Open browser at `http://localhost:3000`, navigate to **Day 6 Outbound Calls**, select a profile, and click **Initiate Outbound Call**!
