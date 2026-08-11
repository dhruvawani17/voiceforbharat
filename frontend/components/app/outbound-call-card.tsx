'use client';

import React, { useState } from 'react';
import { Phone, PhoneCall, ShieldAlert, RefreshCw, CheckCircle2, AlertCircle, Copy } from 'lucide-react';
import { Button } from '@/components/ui/button';

type OutboundProfile = {
  name: string;
  phone: string;
  scheme: string;
  deadline: string;
  category: string;
};

const PRESET_PROFILES: OutboundProfile[] = [
  {
    name: 'Ramesh Kumar',
    phone: '+91 98765 43210',
    scheme: 'PM Mudra Loan (₹5,00,000)',
    deadline: 'Friday (15 Aug)',
    category: 'Pre-Approved Micro Business',
  },
  {
    name: 'Sunita Devi',
    phone: '+91 87654 32109',
    scheme: 'Atal Pension Yojana (APY)',
    deadline: 'Tomorrow (5 PM)',
    category: 'Eligible Citizen Scheme',
  },
  {
    name: 'Rajesh Verma',
    phone: '+91 76543 21098',
    scheme: 'PM Kisan Samman Nidhi',
    deadline: 'In 3 Days',
    category: 'Agriculture Grant',
  },
];

interface OutboundCallCardProps {
  onStartOutboundCall: (details: {
    recipient_name: string;
    phone_number: string;
    scheme_name: string;
    deadline_date: string;
    connectionDetails: any;
  }) => void;
}

export function OutboundCallCard({ onStartOutboundCall }: OutboundCallCardProps) {
  const [selectedProfile, setSelectedProfile] = useState<OutboundProfile>(PRESET_PROFILES[0]);
  const [customName, setCustomName] = useState<string>('Dhruva Wani (youngauraa)');
  const [customPhone, setCustomPhone] = useState<string>('+16062270920');
  const [customScheme, setCustomScheme] = useState<string>(PRESET_PROFILES[0].scheme);
  const [customDeadline, setCustomDeadline] = useState<string>(PRESET_PROFILES[0].deadline);
  
  const [dispatchMode, setDispatchMode] = useState<'simulated' | 'twilio' | 'linphone'>('linphone');
  const [linphoneId, setLinphoneId] = useState<string>('sip:youngauraa@sip.linphone.org');
  const [accountSid] = useState<string>('');
  const [twilioPhoneNumber] = useState<string>('');
  const [copied, setCopied] = useState<boolean>(false);
  
  const [isDialing, setIsDialing] = useState<boolean>(false);
  const [callMessage, setCallMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const handleProfileSelect = (profile: OutboundProfile) => {
    setSelectedProfile(profile);
    setCustomName(profile.name);
    setCustomPhone(profile.phone);
    setCustomScheme(profile.scheme);
    setCustomDeadline(profile.deadline);
  };

  const handleCopySipUri = () => {
    navigator.clipboard.writeText(linphoneId);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleInitiateCall = async () => {
    setIsDialing(true);
    setCallMessage(null);

    try {
      const targetAddress = dispatchMode === 'linphone' ? linphoneId : customPhone;

      const res = await fetch('/api/outbound', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          recipient_name: customName,
          phone_number: targetAddress,
          scheme_name: customScheme,
          deadline_date: customDeadline,
          mode: dispatchMode,
          account_sid: accountSid,
          twilio_phone_number: twilioPhoneNumber,
        }),
      });

      const data = await res.json();
      setIsDialing(false);

      if (res.ok && data.success) {
        if (dispatchMode === 'twilio') {
          setCallMessage({
            type: 'success',
            text: data.message || `Twilio call initiated to ${customPhone}! Your phone will ring shortly.`,
          });
        } else if (dispatchMode === 'linphone') {
          setCallMessage({
            type: 'success',
            text: `SIP call invite sent to ${linphoneId}! Your Linphone softphone app will ring shortly. (Browser web call bypassed).`,
          });
        } else if (data.participantToken) {
          onStartOutboundCall({
            recipient_name: customName,
            phone_number: targetAddress,
            scheme_name: customScheme,
            deadline_date: customDeadline,
            connectionDetails: {
              serverUrl: data.serverUrl,
              roomName: data.roomName,
              participantName: data.participantName,
              participantToken: data.participantToken,
            },
          });
        }
      } else {
        setCallMessage({
          type: 'error',
          text: data.message || 'Call failed. Please verify configuration.',
        });
      }
    } catch (err: any) {
      console.error('Outbound trigger failed:', err);
      setIsDialing(false);
      setCallMessage({
        type: 'error',
        text: err?.message || 'Network error while attempting to place outbound call.',
      });
    }
  };

  return (
    <div className="w-full rounded-3xl border border-emerald-500/20 bg-slate-950/90 backdrop-blur p-6 text-slate-100 shadow-2xl">
      {/* Header */}
      <div className="border-b border-emerald-500/20 pb-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-400 ring-1 ring-emerald-500/30">
              <PhoneCall className="h-5 w-5 animate-pulse" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-emerald-400">
                FinSaathi Outbound Calling Engine
              </h2>
              <p className="text-xs text-slate-400">
                Day 6 – Proactive Financial Scheme Reminders (Murf Falcon TTS)
              </p>
            </div>
          </div>
          <span className="rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-400 ring-1 ring-emerald-500/30">
            Financial Services Track
          </span>
        </div>
      </div>

      <div className="space-y-6 pt-6">
        {/* Mode Selector */}
        <div>
          <label className="mb-2 block text-xs font-medium uppercase tracking-wider text-slate-400">
            Select Call Dispatch Mode
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => { setDispatchMode('linphone'); setCallMessage(null); }}
              className={`rounded-xl border p-3 text-left transition-all ${
                dispatchMode === 'linphone'
                  ? 'border-emerald-500 bg-emerald-500/10 font-semibold text-emerald-300 ring-1 ring-emerald-500'
                  : 'border-slate-800 bg-slate-900/60 text-slate-400 hover:border-slate-700'
              }`}
            >
              <div className="text-sm font-bold">Linphone SIP Call 📞</div>
              <div className="text-[11px] text-slate-400 font-normal">Registered ID: youngauraa</div>
            </button>

            <button
              type="button"
              onClick={() => { setDispatchMode('simulated'); setCallMessage(null); }}
              className={`rounded-xl border p-3 text-left transition-all ${
                dispatchMode === 'simulated'
                  ? 'border-emerald-500 bg-emerald-500/10 font-semibold text-emerald-300 ring-1 ring-emerald-500'
                  : 'border-slate-800 bg-slate-900/60 text-slate-400 hover:border-slate-700'
              }`}
            >
              <div className="text-sm font-bold">Browser Voice Call 🌐</div>
              <div className="text-[11px] text-slate-400 font-normal">Real-time Murf Falcon voice in browser</div>
            </button>

            <button
              type="button"
              onClick={() => { setDispatchMode('twilio'); setCallMessage(null); }}
              className={`rounded-xl border p-3 text-left transition-all ${
                dispatchMode === 'twilio'
                  ? 'border-emerald-500 bg-emerald-500/10 font-semibold text-emerald-300 ring-1 ring-emerald-500'
                  : 'border-slate-800 bg-slate-900/60 text-slate-400 hover:border-slate-700'
              }`}
            >
              <div className="text-sm font-bold">Twilio PSTN Call 📲</div>
              <div className="text-[11px] text-slate-400 font-normal">Rings verified phone number</div>
            </button>
          </div>
        </div>

        {/* Linphone SIP Configuration Box */}
        {dispatchMode === 'linphone' && (
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/30 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-semibold text-emerald-400 text-xs">
                <Phone className="h-4 w-4" /> Linphone Registered User Identity
              </div>
              <button
                type="button"
                onClick={handleCopySipUri}
                className="flex items-center gap-1 text-[11px] text-emerald-300 hover:text-emerald-200 bg-emerald-500/20 px-2 py-1 rounded"
              >
                <Copy className="h-3 w-3" /> {copied ? 'Copied!' : 'Copy SIP ID'}
              </button>
            </div>
            <div>
              <label className="text-[11px] text-slate-300">Linphone SIP Address / Username</label>
              <input
                type="text"
                value={linphoneId}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setLinphoneId(e.target.value)}
                placeholder="sip:youngauraa@sip.linphone.org"
                className="mt-1 w-full rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-mono text-emerald-300 focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>
        )}

        {/* Profile Selector */}
        <div>
          <label className="mb-2 block text-xs font-medium uppercase tracking-wider text-slate-400">
            Select Pre-Eligible Citizen Profile
          </label>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            {PRESET_PROFILES.map((p) => (
              <button
                key={p.name}
                type="button"
                onClick={() => handleProfileSelect(p)}
                className={`flex flex-col items-start rounded-lg border p-3 text-left transition-all ${
                  selectedProfile.name === p.name
                    ? 'border-emerald-500 bg-emerald-500/10 text-white ring-1 ring-emerald-500'
                    : 'border-slate-800 bg-slate-900/60 text-slate-300 hover:border-slate-700'
                }`}
              >
                <div className="text-sm font-semibold">{p.name}</div>
                <div className="text-xs text-emerald-400/90">{p.scheme}</div>
                <div className="mt-1 text-[10px] text-slate-400">Deadline: {p.deadline}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Dynamic Input Fields */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="text-xs text-slate-400">Recipient Name</label>
            <input
              type="text"
              value={customName}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setCustomName(e.target.value)}
              className="mt-1 w-full rounded-md border border-slate-800 bg-slate-900 px-3 py-2 text-sm text-slate-100 focus:border-emerald-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="text-xs text-slate-400">Target Phone / SIP Address</label>
            <input
              type="text"
              value={dispatchMode === 'linphone' ? linphoneId : customPhone}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                if (dispatchMode === 'linphone') {
                  setLinphoneId(e.target.value);
                } else {
                  setCustomPhone(e.target.value);
                }
              }}
              placeholder={dispatchMode === 'linphone' ? 'sip:youngauraa@sip.linphone.org' : '+919876543210'}
              className="mt-1 w-full rounded-md border border-slate-800 bg-slate-900 px-3 py-2 text-sm text-slate-100 focus:border-emerald-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="text-xs text-slate-400">Scheme Name</label>
            <input
              type="text"
              value={customScheme}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setCustomScheme(e.target.value)}
              className="mt-1 w-full rounded-md border border-slate-800 bg-slate-900 px-3 py-2 text-sm text-slate-100 focus:border-emerald-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="text-xs text-slate-400">Deadline Date</label>
            <input
              type="text"
              value={customDeadline}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setCustomDeadline(e.target.value)}
              className="mt-1 w-full rounded-md border border-slate-800 bg-slate-900 px-3 py-2 text-sm text-slate-100 focus:border-emerald-500 focus:outline-none"
            />
          </div>
        </div>

        {/* Live Call Result Banner */}
        {callMessage && (
          <div
            className={`rounded-xl border p-4 text-xs ${
              callMessage.type === 'success'
                ? 'border-emerald-500/50 bg-emerald-950/40 text-emerald-200'
                : 'border-rose-500/50 bg-rose-950/40 text-rose-200'
            }`}
          >
            <div className="flex items-center gap-2 font-semibold">
              {callMessage.type === 'success' ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
              ) : (
                <AlertCircle className="h-4 w-4 text-rose-400" />
              )}
              <span>{callMessage.type === 'success' ? 'Outbound Call Session Initialized' : 'Outbound Dial Error'}</span>
            </div>
            <p className="mt-1 text-slate-300">{callMessage.text}</p>
          </div>
        )}

        {/* Step 4 Compliance Box */}
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/20 p-4 text-xs text-emerald-200">
          <div className="flex items-center gap-2 font-semibold text-emerald-400 mb-1">
            <ShieldAlert className="h-4 w-4" /> Step 4 Compliance: Outbound Call Opening Rule
          </div>
          <p className="italic text-slate-300">
            &quot;नमस्ते {customName} जी! मैं भारत फाइनेंस से फिनसाथी बोल रही हूँ। आपके {customScheme} आवेदन पत्र को जमा करने की अंतिम तिथि {customDeadline} को समाप्त हो रही है। यदि आप ऐसी सूचनात्मक कॉल्स प्राप्त नहीं करना चाहते हैं, तो आप किसी भी समय मुझसे &apos;स्टॉप&apos; या &apos;ऑप्ट आउट&apos; कह सकते हैं।&quot;
          </p>
          <div className="mt-2 flex gap-4 text-[11px] text-emerald-400/90 font-medium">
            <span>✓ Who: FinSaathi (Bharat Finance)</span>
            <span>✓ Why: {customScheme} Deadline</span>
            <span>✓ How to Stop: Say &apos;opt out&apos; or &apos;stop&apos;</span>
          </div>
        </div>

        {/* Call Trigger Button */}
        <Button
          onClick={handleInitiateCall}
          disabled={isDialing}
          className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-semibold py-6 text-base shadow-lg shadow-emerald-950/50"
        >
          {isDialing ? (
            <span className="flex items-center gap-2">
              <RefreshCw className="h-5 w-5 animate-spin" /> Connecting Outbound Call...
            </span>
          ) : (
            <span className="flex items-center gap-2">
              <Phone className="h-5 w-5" />{' '}
              {dispatchMode === 'linphone'
                ? `Initiate Outbound Call to Linphone User (${linphoneId})`
                : dispatchMode === 'twilio'
                ? `Call My Phone via Twilio PSTN`
                : `Start Outbound Voice Call to ${customName}`}
            </span>
          )}
        </Button>
      </div>
    </div>
  );
}
