'use client';

import React from 'react';
import { ShieldCheck, Bank, Coins, LockKey } from '@phosphor-icons/react';
import { AgentStateBadge, type AgentDisplayState } from '@/components/app/agent-state-badge';

interface WelcomeViewProps {
  startButtonText: string;
  onStartCall: () => void;
  displayState?: AgentDisplayState;
  onMicError?: (err: Error) => void;
}

export const WelcomeView = ({
  startButtonText,
  onStartCall,
  displayState = 'ready',
  onMicError,
  ref,
}: React.ComponentProps<'div'> & WelcomeViewProps) => {
  const handleStartWithMicCheck = async () => {
    try {
      if (typeof window !== 'undefined' && navigator.mediaDevices?.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        stream.getTracks().forEach((track) => track.stop());
      }
      onStartCall();
    } catch (err: any) {
      console.warn('Microphone permission check failed:', err);
      if (onMicError) {
        onMicError(err instanceof Error ? err : new Error(String(err)));
      } else {
        onStartCall();
      }
    }
  };

  return (
    <div ref={ref} className="w-full max-w-2xl px-4 mx-auto flex flex-col items-center relative z-20 pointer-events-auto">
      <section className="bg-zinc-950/90 backdrop-blur-xl border border-zinc-800/90 hover:border-emerald-500/30 rounded-3xl p-6 md:p-10 shadow-2xl text-center flex flex-col items-center w-full relative z-20 pointer-events-auto transition-all">
        {/* Brand Icon Header */}
        <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-400 via-emerald-500 to-teal-600 text-zinc-950 shadow-xl shadow-emerald-500/25">
          <Bank size={36} weight="bold" />
        </div>

        <h1 className="text-3xl md:text-4xl font-black tracking-tight text-white">
          FinSaathi AI
        </h1>
        <p className="text-emerald-400 font-mono text-xs font-bold tracking-widest uppercase mt-1">
          Bharat Finance Solutions Voice Assistant
        </p>

        <p className="text-zinc-300 text-xs md:text-sm max-w-md pt-3 leading-relaxed font-medium">
          Ask questions about FD interest rates, loan eligibility, document requirements, or general banking services in English or Hindi.
        </p>

        {/* 5-State Component Showcase for Ready State */}
        <div className="mt-6 w-full flex flex-col items-center border-t border-zinc-800/80 pt-6">
          <AgentStateBadge
            state={displayState}
            onStartCall={handleStartWithMicCheck}
            onRestartCall={handleStartWithMicCheck}
          />
        </div>

        {/* Quick Suggestion Chips */}
        <div className="mt-8 w-full">
          <p className="text-[11px] font-mono font-bold uppercase tracking-wider text-zinc-400 mb-3 text-center">
            Suggested Conversation Topics
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-left">
            <button
              onClick={handleStartWithMicCheck}
              className="p-3.5 rounded-2xl bg-zinc-900/90 border border-zinc-800 hover:border-emerald-500/50 hover:bg-zinc-850 transition-all cursor-pointer pointer-events-auto group"
            >
              <div className="flex items-center gap-1.5 font-bold text-xs text-white mb-1 group-hover:text-emerald-400 transition-colors">
                <Coins size={16} className="text-emerald-400 shrink-0" />
                FD Interest Rates
              </div>
              <p className="text-[11px] text-zinc-400 leading-snug">
                "What are your current Fixed Deposit rates?"
              </p>
            </button>

            <button
              onClick={handleStartWithMicCheck}
              className="p-3.5 rounded-2xl bg-zinc-900/90 border border-zinc-800 hover:border-emerald-500/50 hover:bg-zinc-850 transition-all cursor-pointer pointer-events-auto group"
            >
              <div className="flex items-center gap-1.5 font-bold text-xs text-white mb-1 group-hover:text-emerald-400 transition-colors">
                <Bank size={16} className="text-emerald-400 shrink-0" />
                Personal Loans
              </div>
              <p className="text-[11px] text-zinc-400 leading-snug">
                "What documents are needed for loan approval?"
              </p>
            </button>

            <button
              onClick={handleStartWithMicCheck}
              className="p-3.5 rounded-2xl bg-zinc-900/90 border border-zinc-800 hover:border-emerald-500/50 hover:bg-zinc-850 transition-all cursor-pointer pointer-events-auto group"
            >
              <div className="flex items-center gap-1.5 font-bold text-xs text-white mb-1 group-hover:text-emerald-400 transition-colors">
                <LockKey size={16} className="text-emerald-400 shrink-0" />
                Security Rules
              </div>
              <p className="text-[11px] text-zinc-400 leading-snug">
                "FinSaathi never asks for OTP or PIN"
              </p>
            </button>
          </div>
        </div>

        {/* Security Trust Footnote */}
        <div className="mt-6 flex items-center gap-1.5 text-[11px] font-medium text-zinc-300 bg-emerald-500/10 px-4 py-2 rounded-full border border-emerald-500/20">
          <ShieldCheck size={16} className="text-emerald-400" />
          <span>Bank-Grade Voice Encryption & Security Guardrails Active</span>
        </div>
      </section>
    </div>
  );
};
