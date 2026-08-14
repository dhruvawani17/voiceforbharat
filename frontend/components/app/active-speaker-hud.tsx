'use client';

import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Bot, UserCheck, Sparkles, Volume2, Ear, Cpu, ArrowRightLeft } from 'lucide-react';
import { cn } from '@/lib/shadcn/utils';

export interface ActiveAgentInfo {
  name: string;
  role: string;
  isSpecialist: boolean;
  reason?: string;
}

interface ActiveSpeakerHudProps {
  activeAgent: ActiveAgentInfo;
  agentState?: string;
  className?: string;
}

export function ActiveSpeakerHud({
  activeAgent,
  agentState,
  className,
}: ActiveSpeakerHudProps) {
  const isSpecialist = activeAgent.isSpecialist;

  return (
    <div className={cn('flex flex-col items-center gap-2.5 w-full max-w-lg mx-auto pointer-events-auto', className)}>
      {/* Top Agent Status Banner */}
      <motion.div
        layout
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className={cn(
          'w-full rounded-2xl border px-4 py-3 shadow-xl backdrop-blur-xl transition-all duration-500',
          isSpecialist
            ? 'border-purple-500/60 bg-purple-950/90 text-purple-100 shadow-purple-500/30 ring-2 ring-purple-500/40'
            : 'border-emerald-500/40 bg-emerald-950/85 text-emerald-100 shadow-emerald-500/20 ring-1 ring-emerald-500/20'
        )}
      >
        <div className="flex items-center justify-between gap-3">
          {/* Avatar Icon */}
          <div
            className={cn(
              'h-11 w-11 rounded-xl flex items-center justify-center font-bold text-white shadow-lg transition-transform duration-300',
              isSpecialist
                ? 'bg-gradient-to-br from-purple-500 via-indigo-600 to-purple-700 shadow-purple-500/40 scale-105'
                : 'bg-gradient-to-br from-emerald-500 via-teal-600 to-emerald-700 shadow-emerald-500/30'
            )}
          >
            {isSpecialist ? (
              <UserCheck className="h-6 w-6 animate-pulse" />
            ) : (
              <Bot className="h-6 w-6" />
            )}
          </div>

          {/* Agent Info Title & Role */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-extrabold text-sm tracking-tight text-white truncate">
                {activeAgent.name}
              </span>
              <span
                className={cn(
                  'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-mono font-extrabold uppercase tracking-wider',
                  isSpecialist
                    ? 'bg-purple-400/20 text-purple-300 border border-purple-400/40 animate-pulse'
                    : 'bg-emerald-400/20 text-emerald-300 border border-emerald-400/30'
                )}
              >
                {isSpecialist ? <Sparkles className="h-3 w-3" /> : <Bot className="h-3 w-3" />}
                {isSpecialist ? 'Specialist Active' : 'Main Agent Active'}
              </span>
            </div>
            <p className="text-xs text-white/70 font-medium truncate mt-0.5">
              {activeAgent.role}
            </p>
          </div>

          {/* Visual Handoff Indicator Pill */}
          {isSpecialist && (
            <div className="hidden sm:flex items-center gap-1 bg-purple-900/60 border border-purple-400/30 px-2.5 py-1 rounded-full text-[11px] font-mono text-purple-200">
              <ArrowRightLeft className="h-3 w-3 text-purple-400 animate-spin" />
              <span>HANDOFF</span>
            </div>
          )}
        </div>

        {/* Optional Handoff Reason Line */}
        {isSpecialist && activeAgent.reason && (
          <div className="mt-2.5 pt-2 border-t border-purple-500/20 flex items-center gap-1.5 text-[11px] text-purple-200/90 font-mono">
            <span className="font-bold text-purple-300 uppercase">Reason:</span>
            <span className="italic truncate">&ldquo;{activeAgent.reason}&rdquo;</span>
          </div>
        )}
      </motion.div>

      {/* Speaker Activity Banner (WHO IS SPEAKING ON SCREEN) */}
      <AnimatePresence mode="wait">
        {agentState === 'speaking' && (
          <motion.div
            key="speaking-hud"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            transition={{ duration: 0.2 }}
            className={cn(
              'flex items-center justify-center gap-2.5 px-5 py-2 rounded-full border shadow-2xl font-mono text-xs font-extrabold uppercase tracking-wider backdrop-blur-md',
              isSpecialist
                ? 'bg-purple-600 text-white border-purple-300/80 shadow-purple-500/50 ring-4 ring-purple-500/30 animate-pulse'
                : 'bg-emerald-600 text-white border-emerald-300/80 shadow-emerald-500/50 ring-4 ring-emerald-500/30'
            )}
          >
            <Volume2 className="h-4 w-4 animate-bounce" />
            <span>
              NOW SPEAKING: {isSpecialist ? 'YOJANA SAATHI (SPECIALIST)' : 'FINSAATHI (MAIN ADVISOR)'}
            </span>
            <div className="flex items-center gap-0.5 ml-1">
              <span className="h-2 w-1 bg-white rounded-full animate-bounce [animation-delay:0ms]" />
              <span className="h-3 w-1 bg-white rounded-full animate-bounce [animation-delay:150ms]" />
              <span className="h-2 w-1 bg-white rounded-full animate-bounce [animation-delay:300ms]" />
            </div>
          </motion.div>
        )}

        {agentState === 'listening' && (
          <motion.div
            key="listening-hud"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            transition={{ duration: 0.2 }}
            className={cn(
              'flex items-center justify-center gap-2 px-4 py-1.5 rounded-full border text-xs font-mono font-bold uppercase tracking-wider backdrop-blur-md',
              isSpecialist
                ? 'bg-purple-950/80 text-purple-300 border-purple-500/40'
                : 'bg-blue-950/80 text-blue-300 border-blue-500/40'
            )}
          >
            <Ear className="h-3.5 w-3.5 animate-pulse" />
            <span>LISTENING TO YOU ({activeAgent.name})</span>
          </motion.div>
        )}

        {agentState === 'thinking' && (
          <motion.div
            key="thinking-hud"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            transition={{ duration: 0.2 }}
            className={cn(
              'flex items-center justify-center gap-2 px-4 py-1.5 rounded-full border text-xs font-mono font-bold uppercase tracking-wider backdrop-blur-md',
              isSpecialist
                ? 'bg-purple-900/80 text-purple-200 border-purple-400/50'
                : 'bg-amber-950/80 text-amber-300 border-amber-500/40'
            )}
          >
            <Cpu className="h-3.5 w-3.5 animate-spin text-amber-400" />
            <span>
              {isSpecialist
                ? 'Yojana Saathi is analyzing scheme requirements...'
                : 'FinSaathi is retrieving financial rates...'}
            </span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
