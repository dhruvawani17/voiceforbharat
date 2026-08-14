'use client';

import React, { useEffect, useState } from 'react';
import { useRoomContext } from '@livekit/components-react';
import { RoomEvent } from 'livekit-client';
import { motion, AnimatePresence } from 'motion/react';
import { ShieldCheck, WifiOff, X, TrendingUp, Award, Users, Sparkles } from 'lucide-react';

export function LiveRateCard() {
  const room = useRoomContext();
  const [data, setData] = useState<any>(null);
  const [type, setType] = useState<string | null>(null);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    if (!room) return;

    const handleDataReceived = (payload: Uint8Array, participant?: any, kind?: any, topic?: string) => {
      try {
        const text = new TextDecoder().decode(payload);
        const json = JSON.parse(text);
        if (
          json &&
          (json.type === 'FINANCIAL_RATES' ||
            json.type === 'SCHEME_ELIGIBILITY' ||
            json.type === 'AGENT_HANDOFF')
        ) {
          setData(json.data);
          setType(json.type);
          setIsOpen(true);
        }
      } catch (err) {
        console.error('Failed to parse domain_data packet:', err);
      }
    };

    room.on(RoomEvent.DataReceived, handleDataReceived);
    return () => {
      room.off(RoomEvent.DataReceived, handleDataReceived);
    };
  }, [room]);

  if (!isOpen || !data) return null;

  const isLive = data.status === 'LIVE';
  const isEligible = data.status === 'ELIGIBLE';
  const isHandoff = type === 'AGENT_HANDOFF';

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: -20, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: -20, scale: 0.95 }}
        transition={{ duration: 0.3, ease: 'easeOut' }}
        className={`fixed top-24 right-4 z-50 w-80 md:w-96 rounded-2xl border p-4 shadow-2xl backdrop-blur-xl ${
          isHandoff
            ? 'border-purple-500/30 bg-purple-950/85 text-purple-100 dark:border-purple-500/40 dark:bg-purple-950/90 shadow-purple-500/20'
            : 'border-white/20 bg-background/80 dark:border-white/10 dark:bg-zinc-900/90'
        }`}
      >
        {/* Card Header */}
        <div className="flex items-center justify-between border-b border-border/50 pb-3">
          <div className="flex items-center gap-2">
            <div
              className={`rounded-lg p-2 ${
                isHandoff
                  ? 'bg-purple-500/20 text-purple-300'
                  : type === 'SCHEME_ELIGIBILITY'
                  ? 'bg-emerald-500/10 text-emerald-500 dark:bg-emerald-400/10'
                  : 'bg-emerald-500/10 text-emerald-500'
              }`}
            >
              {isHandoff ? (
                <Users className="h-5 w-5 animate-pulse" />
              ) : type === 'SCHEME_ELIGIBILITY' ? (
                <Award className="h-5 w-5" />
              ) : (
                <TrendingUp className="h-5 w-5" />
              )}
            </div>
            <div>
              <h4 className="text-sm font-bold text-foreground">
                {isHandoff ? data.active_agent : data.title || 'Financial Live Rates'}
              </h4>
              <p className="text-[11px] text-muted-foreground">
                {isHandoff ? data.role : `As of ${data.timestamp || 'Today'}`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {isHandoff && (
              <span className="inline-flex items-center gap-1 rounded-full bg-purple-500/20 px-2.5 py-0.5 text-xs font-bold text-purple-300 uppercase tracking-wider">
                <Sparkles className="h-3 w-3" />
                Handoff
              </span>
            )}
            {isLive && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Live Data
              </span>
            )}
            {isEligible && (
              <span className="inline-flex items-center gap-1 rounded-full bg-blue-500/15 px-2.5 py-0.5 text-xs font-medium text-blue-600 dark:text-blue-400">
                <ShieldCheck className="h-3 w-3" />
                Eligible
              </span>
            )}
            {!isHandoff && !isLive && !isEligible && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-xs font-medium text-amber-600 dark:text-amber-400">
                <WifiOff className="h-3 w-3" />
                Baseline Cached
              </span>
            )}

            <button
              onClick={() => setIsOpen(false)}
              className="rounded-full p-1 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Agent Handoff Body */}
        {isHandoff && (
          <div className="mt-3 space-y-2 text-xs">
            <div className="rounded-xl bg-purple-500/10 border border-purple-500/20 p-3 text-purple-200">
              <span className="text-[10px] font-mono uppercase tracking-wider text-purple-300/80 font-bold block mb-1">
                Handover Reason:
              </span>
              <p className="text-xs text-purple-100 font-medium italic">
                &ldquo;{data.handover_reason || 'Specialist query routed'}&rdquo;
              </p>
            </div>
          </div>
        )}

        {/* Financial Rates Body */}
        {type === 'FINANCIAL_RATES' && (
          <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
            <div className="rounded-xl bg-muted/40 p-2.5">
              <span className="text-[10px] uppercase tracking-wider text-muted-foreground">1-Year FD</span>
              <p className="mt-0.5 text-base font-bold text-foreground">{data.fd_1yr || '7.25%'}</p>
            </div>
            <div className="rounded-xl bg-muted/40 p-2.5">
              <span className="text-[10px] uppercase tracking-wider text-muted-foreground">3-Year FD</span>
              <p className="mt-0.5 text-base font-bold text-foreground">{data.fd_3yr || '7.50%'}</p>
            </div>
            <div className="rounded-xl bg-muted/40 p-2.5">
              <span className="text-[10px] uppercase tracking-wider text-muted-foreground">Personal Loan</span>
              <p className="mt-0.5 text-base font-bold text-foreground">{data.personal_loan || '10.50%'}</p>
            </div>
            <div className="rounded-xl bg-muted/40 p-2.5">
              <span className="text-[10px] uppercase tracking-wider text-muted-foreground">PM Mudra Loan</span>
              <p className="mt-0.5 text-base font-bold text-emerald-600 dark:text-emerald-400">{data.mudra_loan || '8.50%'}</p>
            </div>
            {data.senior_bonus && (
              <div className="col-span-2 rounded-xl bg-emerald-500/10 p-2 text-center text-emerald-600 dark:text-emerald-400">
                Senior Citizen Bonus: <span className="font-bold">{data.senior_bonus}</span> extra yield
              </div>
            )}
          </div>
        )}

        {/* Scheme Eligibility Body */}
        {type === 'SCHEME_ELIGIBILITY' && (
          <div className="mt-3 space-y-2 text-xs">
            {data.max_amount && (
              <div className="flex justify-between items-center rounded-xl bg-muted/40 p-2.5">
                <span className="text-muted-foreground">Max Amount:</span>
                <span className="font-bold text-foreground">{data.max_amount}</span>
              </div>
            )}
            {data.interest_rate && (
              <div className="flex justify-between items-center rounded-xl bg-muted/40 p-2.5">
                <span className="text-muted-foreground">Interest Rate:</span>
                <span className="font-bold text-emerald-600 dark:text-emerald-400">{data.interest_rate}</span>
              </div>
            )}
            {data.collateral && (
              <div className="flex justify-between items-center rounded-xl bg-muted/40 p-2.5">
                <span className="text-muted-foreground">Collateral:</span>
                <span className="font-semibold text-foreground">{data.collateral}</span>
              </div>
            )}
            {data.dbt_benefit && (
              <div className="flex justify-between items-center rounded-xl bg-muted/40 p-2.5">
                <span className="text-muted-foreground">DBT Benefit:</span>
                <span className="font-bold text-emerald-600 dark:text-emerald-400">{data.dbt_benefit}</span>
              </div>
            )}
          </div>
        )}
      </motion.div>
    </AnimatePresence>
  );
}
