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
        // Stop temporary track right away, LiveKit will handle its own stream
        stream.getTracks().forEach((track) => track.stop());
      }
      onStartCall();
    } catch (err: any) {
      console.warn('Microphone permission check failed:', err);
      if (onMicError) {
        onMicError(err instanceof Error ? err : new Error(String(err)));
      } else {
        // Fallback to start call directly if no error handler provided
        onStartCall();
      }
    }
  };

  return (
    <div ref={ref} className="w-full max-w-2xl px-4 mx-auto flex flex-col items-center">
      <section className="bg-background/80 backdrop-blur-md border border-emerald-500/15 rounded-3xl p-6 md:p-8 shadow-xl text-center flex flex-col items-center w-full">
        {/* Brand Icon Header */}
        <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-700 text-white shadow-lg shadow-emerald-600/30">
          <Bank size={36} weight="bold" />
        </div>

        <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-foreground">
          FinSaathi AI
        </h1>
        <p className="text-emerald-600 dark:text-emerald-400 font-mono text-xs font-semibold tracking-wide uppercase mt-1">
          Bharat Finance Solutions Voice Assistant
        </p>

        <p className="text-muted-foreground text-xs md:text-sm max-w-md pt-3 leading-relaxed">
          Ask questions about FD interest rates, loan eligibility, document requirements, or general banking services in English or Hindi.
        </p>

        {/* 5-State Component Showcase for Ready State */}
        <div className="mt-6 w-full flex flex-col items-center border-t border-border/50 pt-6">
          <AgentStateBadge
            state={displayState}
            onStartCall={handleStartWithMicCheck}
            onRestartCall={handleStartWithMicCheck}
          />
        </div>

        {/* Quick Suggestion Chips */}
        <div className="mt-8 w-full">
          <p className="text-[11px] font-mono font-semibold uppercase tracking-wider text-muted-foreground mb-3 text-center">
            Suggested Conversation Topics
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-left">
            <div className="p-3 rounded-xl bg-muted/40 border border-border/60 hover:border-emerald-500/30 transition-all">
              <div className="flex items-center gap-1.5 font-semibold text-xs text-foreground mb-1">
                <Coins size={14} className="text-emerald-500 shrink-0" />
                FD Interest Rates
              </div>
              <p className="text-[11px] text-muted-foreground leading-snug">
                "What are your current Fixed Deposit rates?"
              </p>
            </div>

            <div className="p-3 rounded-xl bg-muted/40 border border-border/60 hover:border-emerald-500/30 transition-all">
              <div className="flex items-center gap-1.5 font-semibold text-xs text-foreground mb-1">
                <Bank size={14} className="text-emerald-500 shrink-0" />
                Personal Loans
              </div>
              <p className="text-[11px] text-muted-foreground leading-snug">
                "What documents are needed for loan approval?"
              </p>
            </div>

            <div className="p-3 rounded-xl bg-muted/40 border border-border/60 hover:border-emerald-500/30 transition-all">
              <div className="flex items-center gap-1.5 font-semibold text-xs text-foreground mb-1">
                <LockKey size={14} className="text-emerald-500 shrink-0" />
                Security Rules
              </div>
              <p className="text-[11px] text-muted-foreground leading-snug">
                "FinSaathi never asks for OTP or PIN"
              </p>
            </div>
          </div>
        </div>

        {/* Security Trust Footnote */}
        <div className="mt-6 flex items-center gap-1.5 text-[11px] text-muted-foreground bg-emerald-500/5 px-3 py-1.5 rounded-full border border-emerald-500/10">
          <ShieldCheck size={14} className="text-emerald-500" />
          <span>Bank-Grade Voice Encryption & Security Guardrails Active</span>
        </div>
      </section>
    </div>
  );
};
