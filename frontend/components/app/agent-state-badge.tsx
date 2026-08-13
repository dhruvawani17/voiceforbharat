'use client';

import React from 'react';
import { Waveform, Ear, SpeakerHigh, PhoneX, Play, Spinner, ShieldCheck } from '@phosphor-icons/react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/shadcn/utils';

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
          label: 'Listening to you',
          subtitle: 'FinSaathi is listening. Speak clearly into your mic',
          badgeClass: 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20 ring-2 ring-blue-500/30',
          dotClass: 'bg-blue-500 animate-pulse',
          icon: <Ear size={18} className="animate-pulse text-blue-500" />,
        };
      case 'speaking':
        return {
          label: 'FinSaathi is speaking',
          subtitle: 'Agent is speaking to answer your question',
          badgeClass: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border-emerald-500/40 ring-2 ring-emerald-500/40',
          dotClass: 'bg-emerald-400 animate-ping',
          icon: <SpeakerHigh size={18} className="animate-bounce text-emerald-500" />,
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
        <div className="flex items-center gap-1 h-4 px-3 py-1 bg-blue-500/10 rounded-full border border-blue-500/20">
          <span className="text-[10px] font-mono text-blue-500 font-semibold mr-1">YOU:</span>
          <span className="w-1 h-3 bg-blue-500 rounded-full animate-bounce [animation-delay:0ms]" />
          <span className="w-1 h-4 bg-blue-500 rounded-full animate-bounce [animation-delay:150ms]" />
          <span className="w-1 h-2 bg-blue-500 rounded-full animate-bounce [animation-delay:300ms]" />
          <span className="w-1 h-4 bg-blue-500 rounded-full animate-bounce [animation-delay:450ms]" />
        </div>
      )}

      {state === 'speaking' && (
        <div className="flex items-center gap-1 h-4 px-3 py-1 bg-emerald-500/10 rounded-full border border-emerald-500/20">
          <span className="text-[10px] font-mono text-emerald-500 font-semibold mr-1">FINSAATHI:</span>
          <span className="w-1 h-4 bg-emerald-500 rounded-full animate-bounce [animation-delay:100ms]" />
          <span className="w-1 h-2 bg-emerald-500 rounded-full animate-bounce [animation-delay:250ms]" />
          <span className="w-1 h-4 bg-emerald-500 rounded-full animate-bounce [animation-delay:400ms]" />
          <span className="w-1 h-3 bg-emerald-500 rounded-full animate-bounce [animation-delay:550ms]" />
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
