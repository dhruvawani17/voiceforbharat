'use client';

import React, { useEffect, useState } from 'react';
import { useRoomContext } from '@livekit/components-react';
import { RoomEvent } from 'livekit-client';
import { motion, AnimatePresence } from 'motion/react';
import { Bot, UserCheck, ArrowRightLeft, Sparkles, X } from 'lucide-react';

export function AgentHandoffCard() {
  const room = useRoomContext();
  const [handoffData, setHandoffData] = useState<{
    active_agent: string;
    role: string;
    handover_reason?: string;
    timestamp?: string;
  } | null>(null);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    if (!room) return;

    const handleDataReceived = (payload: Uint8Array) => {
      try {
        const text = new TextDecoder().decode(payload);
        const json = JSON.parse(text);
        if (json && json.type === 'AGENT_HANDOFF') {
          setHandoffData(json.data);
          setIsOpen(true);
        }
      } catch (err) {
        console.error('Failed to parse agent handoff packet:', err);
      }
    };

    room.on(RoomEvent.DataReceived, handleDataReceived);
    return () => {
      room.off(RoomEvent.DataReceived, handleDataReceived);
    };
  }, [room]);

  if (!isOpen || !handoffData) return null;

  const isSpecialist = handoffData.active_agent.includes('Yojana Saathi') || handoffData.role.includes('Specialist');

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: -20, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: -20, scale: 0.95 }}
        transition={{ duration: 0.4, ease: 'easeOut' }}
        className="fixed top-6 left-1/2 -translate-x-1/2 z-50 w-full max-w-md px-4"
      >
        <div
          className={`rounded-2xl border p-4 shadow-2xl backdrop-blur-xl transition-all duration-500 ${
            isSpecialist
              ? 'border-purple-500/30 bg-purple-950/80 text-purple-100 dark:border-purple-500/40 dark:bg-purple-950/90 shadow-purple-500/20'
              : 'border-emerald-500/30 bg-emerald-950/80 text-emerald-100 dark:border-emerald-500/40 dark:bg-emerald-950/90 shadow-emerald-500/20'
          }`}
        >
          {/* Header Badge */}
          <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
            <div className="flex items-center gap-2">
              <span
                className={`inline-flex items-center justify-center p-1.5 rounded-lg ${
                  isSpecialist ? 'bg-purple-500/20 text-purple-300' : 'bg-emerald-500/20 text-emerald-300'
                }`}
              >
                <ArrowRightLeft className="h-4 w-4 animate-pulse" />
              </span>
              <span className="font-mono text-[11px] font-extrabold uppercase tracking-wider text-white/90">
                Agent Handoff Executed
              </span>
            </div>

            <div className="flex items-center gap-2">
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                  isSpecialist ? 'bg-purple-400/20 text-purple-300' : 'bg-emerald-400/20 text-emerald-300'
                }`}
              >
                <Sparkles className="h-3 w-3" />
                {isSpecialist ? 'Specialist Active' : 'Main Agent Active'}
              </span>

              <button
                onClick={() => setIsOpen(false)}
                className="rounded-full p-1 text-white/60 hover:bg-white/10 hover:text-white transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Active Agent Info */}
          <div className="mt-3 flex items-start gap-3">
            <div
              className={`h-10 w-10 rounded-xl flex items-center justify-center font-bold text-white shadow-md ${
                isSpecialist ? 'bg-gradient-to-br from-purple-500 to-indigo-600' : 'bg-gradient-to-br from-emerald-500 to-teal-600'
              }`}
            >
              {isSpecialist ? <UserCheck className="h-5 w-5" /> : <Bot className="h-5 w-5" />}
            </div>

            <div className="flex-1 min-w-0">
              <h4 className="text-sm font-bold text-white truncate">{handoffData.active_agent}</h4>
              <p className="text-xs text-white/70 font-medium">{handoffData.role}</p>

              {handoffData.handover_reason && (
                <p className="mt-1 text-[11px] text-white/60 line-clamp-1 italic">
                  &ldquo;{handoffData.handover_reason}&rdquo;
                </p>
              )}
            </div>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
