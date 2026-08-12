'use client';

import React, { useEffect, useState } from 'react';
import { useRoomContext } from '@livekit/components-react';
import { RoomEvent } from 'livekit-client';
import { motion, AnimatePresence } from 'motion/react';
import { ShieldAlert, UserCheck, Clock, CheckCircle2, X, AlertTriangle, PhoneCall } from 'lucide-react';

export function HumanHelpCard() {
  const room = useRoomContext();
  const [data, setData] = useState<any>(null);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    if (!room) return;

    const handleDataReceived = (payload: Uint8Array, participant?: any, kind?: any, topic?: string) => {
      try {
        const text = new TextDecoder().decode(payload);
        const json = JSON.parse(text);
        if (json && json.type === 'HUMAN_ESCALATION') {
          setData(json.data);
          setIsOpen(true);
        }
      } catch (err) {
        console.error('Failed to parse HUMAN_ESCALATION packet:', err);
      }
    };

    room.on(RoomEvent.DataReceived, handleDataReceived);
    return () => {
      room.off(RoomEvent.DataReceived, handleDataReceived);
    };
  }, [room]);

  if (!isOpen || !data) return null;

  const isEmergency = data.urgency === 'Emergency' || data.urgency === 'High';

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 20, scale: 0.95 }}
        transition={{ duration: 0.3, ease: 'easeOut' }}
        className="fixed bottom-24 right-4 z-50 w-80 md:w-96 rounded-2xl border border-amber-500/30 bg-background/90 p-4 shadow-2xl backdrop-blur-xl dark:border-amber-400/20 dark:bg-zinc-900/95"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border/50 pb-3">
          <div className="flex items-center gap-2">
            <div className={`rounded-lg p-2 ${isEmergency ? 'bg-red-500/10 text-red-500' : 'bg-amber-500/10 text-amber-500'}`}>
              {isEmergency ? <ShieldAlert className="h-5 w-5" /> : <UserCheck className="h-5 w-5" />}
            </div>
            <div>
              <h4 className="text-sm font-semibold text-foreground">Human Help Request Created</h4>
              <p className="text-[11px] font-mono text-amber-600 dark:text-amber-400 font-bold">
                Ref ID: {data.ticket_id}
              </p>
            </div>
          </div>
          <button
            onClick={() => setIsOpen(false)}
            className="rounded-full p-1 text-muted-foreground hover:bg-accent hover:text-foreground transition"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Content Body */}
        <div className="mt-3 space-y-2.5 text-xs text-foreground/90">
          <div className="flex justify-between items-center bg-muted/40 px-2.5 py-1.5 rounded-lg border border-border/40">
            <span className="text-muted-foreground">Urgency Level:</span>
            <span className={`font-semibold px-2 py-0.5 rounded text-[10px] ${
              data.urgency === 'Emergency' ? 'bg-red-500/20 text-red-600 dark:text-red-400' :
              data.urgency === 'High' ? 'bg-orange-500/20 text-orange-600 dark:text-orange-400' :
              'bg-amber-500/20 text-amber-600 dark:text-amber-400'
            }`}>
              {data.urgency} Urgency
            </span>
          </div>

          <div className="bg-muted/30 p-2.5 rounded-lg border border-border/40">
            <span className="font-medium text-muted-foreground block text-[10px] uppercase tracking-wider mb-1">Issue Category</span>
            <p className="font-medium text-foreground">{data.category}</p>
          </div>

          <div className="bg-muted/30 p-2.5 rounded-lg border border-border/40">
            <span className="font-medium text-muted-foreground block text-[10px] uppercase tracking-wider mb-1">Sanitized Summary</span>
            <p className="text-muted-foreground line-clamp-3">{data.issue_summary}</p>
          </div>

          {/* Follow up expectation */}
          <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 p-2 rounded-lg text-[11px] font-medium border border-emerald-500/20">
            <Clock className="h-4 w-4 flex-shrink-0" />
            <span>Human representative will call back via {data.follow_up_method || 'Phone'} within 24 hours.</span>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
