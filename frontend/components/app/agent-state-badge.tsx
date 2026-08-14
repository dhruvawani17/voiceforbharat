'use client';

import React, { useEffect, useState } from 'react';
import { Waveform, Ear, SpeakerHigh, PhoneX, Play, Spinner, ShieldCheck, Sparkle, UserCheck } from '@phosphor-icons/react';

import { Button } from '@/components/ui/button';
import { cn } from '@/lib/shadcn/utils';
import { useRoomContext } from '@livekit/components-react';
import { RoomEvent } from 'livekit-client';

export type AgentDisplayState = 'ready' | 'connecting' | 'listening' | 'speaking' | 'call_ended';

interface AgentStateBadgeProps {
  state: AgentDisplayState;
  onStartCall?: () => void;
  onRestartCall?: () => void;
  className?: string;
}

export function AgentStateBadge({
  state,
  onStartCall,
  onRestartCall,
  className,
}: AgentStateBadgeProps) {
  let room: any = null;
  try {
    room = useRoomContext();
  } catch (e) {
    // room context may not be available outside call session
  }

  const [activeAgent, setActiveAgent] = useState<{
    name: string;
    role: string;
    isSpecialist: boolean;
  }>({
    name: 'FinSaathi Main Advisor',
    role: 'Main Financial Assistant',
    isSpecialist: false,
  });

  useEffect(() => {
    if (!room) return;

    const handleDataReceived = (payload: Uint8Array) => {
      try {
        const text = new TextDecoder().decode(payload);
        const json = JSON.parse(text);
        if (json && json.type === 'AGENT_HANDOFF' && json.data) {
          const isSpec =
            json.data.active_agent.includes('Yojana Saathi') ||
            json.data.role.includes('Specialist');
          setActiveAgent({
            name: json.data.active_agent,
            role: json.data.role,
            isSpecialist: isSpec,
          });
        }
      } catch (err) {
        console.error('Failed to parse agent handoff packet in state badge:', err);
      }
    };

    room.on(RoomEvent.DataReceived, handleDataReceived);
    return () => {
      room.off(RoomEvent.DataReceived, handleDataReceived);
    };
  }, [room]);

  const getBadgeContent = () => {
    switch (state) {
      case 'ready':
        return {
          label: 'Ready',
          subtitle: 'Click start to begin your conversation with FinSaathi',
          badgeClass: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
          dotClass: 'bg-emerald-500',
          icon: <ShieldCheck size={18} className="text-emerald-500" />,
        };
      case 'connecting':
        return {
          label: 'Connecting...',
          subtitle: 'Joining call, please wait a moment',
          badgeClass: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20',
          dotClass: 'bg-amber-500 animate-ping',
          icon: <Spinner size={18} className="animate-spin text-amber-500" />,
        };
      case 'listening':
        return {
          label: activeAgent.isSpecialist
            ? `Listening to you (${activeAgent.name})`
            : `Listening to you (${activeAgent.name})`,
          subtitle: activeAgent.isSpecialist
            ? 'Yojana Saathi (Government Scheme Specialist) is listening'
            : 'FinSaathi Main Advisor is listening. Speak clearly into your mic',
          badgeClass: activeAgent.isSpecialist
            ? 'bg-purple-500/15 text-purple-300 border-purple-500/40 ring-2 ring-purple-500/30'
            : 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20 ring-2 ring-blue-500/30',
          dotClass: activeAgent.isSpecialist ? 'bg-purple-400 animate-pulse' : 'bg-blue-500 animate-pulse',
          icon: activeAgent.isSpecialist ? (
            <UserCheck size={18} className="animate-pulse text-purple-400" />
          ) : (
            <Ear size={18} className="animate-pulse text-blue-500" />
          ),
        };
      case 'speaking':
        return {
          label: `${activeAgent.name} is speaking`,
          subtitle: activeAgent.isSpecialist
            ? 'Yojana Saathi Specialist is answering your scheme question'
            : 'FinSaathi Main Advisor is speaking to answer your query',
          badgeClass: activeAgent.isSpecialist
            ? 'bg-purple-500/20 text-purple-200 border-purple-500/50 ring-2 ring-purple-500/50'
            : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border-emerald-500/40 ring-2 ring-emerald-500/40',
          dotClass: activeAgent.isSpecialist ? 'bg-purple-400 animate-ping' : 'bg-emerald-400 animate-ping',
          icon: activeAgent.isSpecialist ? (
            <Sparkle size={18} className="animate-bounce text-purple-400" />
          ) : (
            <SpeakerHigh size={18} className="animate-bounce text-emerald-500" />
          ),

        };
      case 'call_ended':
        return {
          label: 'Call Ended',
          subtitle: 'The conversation has ended. Start again anytime',
          badgeClass: 'bg-zinc-500/10 text-zinc-600 dark:text-zinc-400 border-zinc-500/20',
          dotClass: 'bg-zinc-400',
          icon: <PhoneX size={18} className="text-zinc-400" />,
        };
    }
  };

  const current = getBadgeContent();

  return (
    <div className={cn('flex flex-col items-center gap-3 text-center', className)}>
      {/* 5-State Pill Header */}
      <div
        className={cn(
          'inline-flex items-center gap-2.5 rounded-full border px-4 py-1.5 text-xs font-semibold shadow-sm transition-all duration-300 backdrop-blur-md',
          current.badgeClass
        )}
      >
        <span className={cn('h-2 w-2 rounded-full', current.dotClass)} />
        {current.icon}
        <span className="uppercase tracking-wider font-mono text-[11px]">{current.label}</span>
      </div>

      {/* Descriptive Status Subtitle */}
      <p className="text-xs text-muted-foreground font-medium max-w-sm">
        {current.subtitle}
      </p>

      {/* Speaker visualizer animation bar indicator */}
      {state === 'listening' && (
        <div
          className={cn(
            'flex items-center gap-1 h-4 px-3 py-1 rounded-full border',
            activeAgent.isSpecialist
              ? 'bg-purple-500/10 border-purple-500/20 text-purple-400'
              : 'bg-blue-500/10 border-blue-500/20 text-blue-500'
          )}
        >
          <span className="text-[10px] font-mono font-semibold mr-1">YOU:</span>
          <span className="w-1 h-3 bg-current rounded-full animate-bounce [animation-delay:0ms]" />
          <span className="w-1 h-4 bg-current rounded-full animate-bounce [animation-delay:150ms]" />
          <span className="w-1 h-2 bg-current rounded-full animate-bounce [animation-delay:300ms]" />
          <span className="w-1 h-4 bg-current rounded-full animate-bounce [animation-delay:450ms]" />
        </div>
      )}

      {state === 'speaking' && (
        <div
          className={cn(
            'flex items-center gap-1 h-4 px-3 py-1 rounded-full border',
            activeAgent.isSpecialist
              ? 'bg-purple-500/10 border-purple-500/20 text-purple-400'
              : 'bg-emerald-500/10 border-emerald-500/20 text-emerald-500'
          )}
        >
          <span className="text-[10px] font-mono font-semibold mr-1 uppercase">
            {activeAgent.isSpecialist ? 'YOJANA SAATHI:' : 'FINSAATHI:'}
          </span>
          <span className="w-1 h-4 bg-current rounded-full animate-bounce [animation-delay:100ms]" />
          <span className="w-1 h-2 bg-current rounded-full animate-bounce [animation-delay:250ms]" />
          <span className="w-1 h-4 bg-current rounded-full animate-bounce [animation-delay:400ms]" />
          <span className="w-1 h-3 bg-current rounded-full animate-bounce [animation-delay:550ms]" />
        </div>
      )}

      {/* Ready Button */}
      {state === 'ready' && onStartCall && (
        <Button
          size="lg"
          onClick={(e) => {
            e.stopPropagation();
            onStartCall();
          }}
          className="mt-3 w-72 h-12 rounded-full bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-mono text-xs font-extrabold tracking-wider uppercase shadow-xl shadow-emerald-500/30 transition-all hover:scale-105 active:scale-95 cursor-pointer pointer-events-auto relative z-30 border border-emerald-400/40"
        >
          <Play size={18} weight="fill" className="mr-2 fill-zinc-950" />
          Start FinSaathi Assistant
        </Button>
      )}

      {/* Call Ended Restart Button */}
      {state === 'call_ended' && onRestartCall && (
        <Button
          size="lg"
          onClick={(e) => {
            e.stopPropagation();
            onRestartCall();
          }}
          className="mt-3 w-72 h-12 rounded-full bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-mono text-xs font-extrabold tracking-wider uppercase shadow-xl shadow-emerald-500/30 transition-all hover:scale-105 active:scale-95 cursor-pointer pointer-events-auto relative z-30 border border-emerald-400/40"
        >
          <Play size={18} weight="fill" className="mr-2 fill-zinc-950" />
          Start New Conversation
        </Button>
      )}
    </div>
  );
}
