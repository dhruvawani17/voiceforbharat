'use client';

import React, { useState, useEffect } from 'react';
import { useTheme } from 'next-themes';
import { AnimatePresence, motion } from 'motion/react';
import { useSessionContext } from '@livekit/components-react';
import type { AppConfig } from '@/app-config';
import { AgentSessionView_01 } from '@/components/agents-ui/blocks/agent-session-view-01';
import { WelcomeView } from '@/components/app/welcome-view';
import { MicPermissionModal } from '@/components/app/mic-permission-modal';
import type { AgentDisplayState } from '@/components/app/agent-state-badge';
import { HumanHelpCard } from '@/components/app/human-help-card';
import { EscalationsDashboard } from '@/components/app/escalations-dashboard';
import { AnalyticsDashboard } from '@/components/app/analytics-dashboard';
import { Phone, ShieldAlert, BarChart3 } from 'lucide-react';

const MotionWelcomeView = motion.create(WelcomeView);
const MotionSessionView = motion.create(AgentSessionView_01);

const VIEW_MOTION_PROPS = {
  variants: {
    visible: {
      opacity: 1,
    },
    hidden: {
      opacity: 0,
    },
  },
  initial: 'hidden',
  animate: 'visible',
  exit: 'hidden',
  transition: {
    duration: 0.5,
    ease: 'linear',
  },
};

interface ViewControllerProps {
  appConfig: AppConfig;
}

export function ViewController({ appConfig }: ViewControllerProps) {
  const { isConnected, start } = useSessionContext();
  const { resolvedTheme } = useTheme();

  const [isConnecting, setIsConnecting] = useState(false);
  const [hasEnded, setHasEnded] = useState(false);
  const [wasConnectedOnce, setWasConnectedOnce] = useState(false);

  const [micErrorModalOpen, setMicErrorModalOpen] = useState(false);
  const [micErrorMessage, setMicErrorMessage] = useState('');
  const [activeTab, setActiveTab] = useState<'agent' | 'escalations' | 'analytics'>('agent');

  useEffect(() => {
    if (isConnected) {
      setIsConnecting(false);
      setWasConnectedOnce(true);
    } else if (wasConnectedOnce && !isConnected) {
      setHasEnded(true);
    }
  }, [isConnected, wasConnectedOnce]);

  const handleStartCall = async () => {
    setHasEnded(false);
    setIsConnecting(true);
    try {
      await start();
    } catch (err: any) {
      setIsConnecting(false);
      if (
        err?.name === 'NotAllowedError' ||
        err?.name === 'PermissionDeniedError' ||
        err?.message?.toLowerCase().includes('permission') ||
        err?.message?.toLowerCase().includes('microphone')
      ) {
        setMicErrorMessage(err?.message || 'Microphone permission was denied by browser.');
        setMicErrorModalOpen(true);
      }
    }
  };

  const handleMicError = (err: Error) => {
    setIsConnecting(false);
    setMicErrorMessage(err.message || 'Microphone access is blocked.');
    setMicErrorModalOpen(true);
  };

  const handleRestart = () => {
    setHasEnded(false);
    handleStartCall();
  };

  let displayState: AgentDisplayState = 'ready';
  if (hasEnded) {
    displayState = 'call_ended';
  } else if (isConnecting && !isConnected) {
    displayState = 'connecting';
  } else if (isConnected) {
    displayState = 'listening';
  }

  return (
    <div className="w-full min-h-screen flex flex-col items-center bg-background text-foreground">
      {/* Top Header Mode Navigation Bar */}
      {!isConnected && (
        <header className="w-full sticky top-0 z-50 bg-zinc-950/90 backdrop-blur-xl border-b border-zinc-800/80 px-4 md:px-8 py-3 flex flex-wrap items-center justify-between gap-3 shadow-2xl pointer-events-auto">
          {/* Left Brand Identifier */}
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center text-white shadow-md shadow-emerald-500/20 font-bold text-base">
              FS
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-sm tracking-tight text-white">FinSaathi AI</span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  Financial Services
                </span>
              </div>
              <span className="text-[11px] text-zinc-400 font-medium hidden sm:inline">Bharat Finance Solutions • Murf Falcon TTS</span>
            </div>
          </div>

          {/* Right Mode Toggle Navigation */}
          <div className="flex items-center gap-1.5 bg-zinc-900/90 p-1.5 rounded-full border border-zinc-800 shadow-inner">
            <button
              onClick={() => setActiveTab('agent')}
              className={`flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer pointer-events-auto ${
                activeTab === 'agent'
                  ? 'bg-emerald-500 text-zinc-950 shadow-md shadow-emerald-500/30 scale-105'
                  : 'text-zinc-300 hover:text-white hover:bg-zinc-800'
              }`}
            >
              <Phone className="h-3.5 w-3.5" />
              Voice Assistant
            </button>

            <button
              onClick={() => setActiveTab('analytics')}
              className={`flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer pointer-events-auto ${
                activeTab === 'analytics'
                  ? 'bg-emerald-500 text-zinc-950 shadow-md shadow-emerald-500/30 scale-105'
                  : 'text-zinc-300 hover:text-white hover:bg-zinc-800'
              }`}
            >
              <BarChart3 className="h-3.5 w-3.5" />
              Call Analytics (Day 8)
            </button>

            <button
              onClick={() => setActiveTab('escalations')}
              className={`flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer pointer-events-auto ${
                activeTab === 'escalations'
                  ? 'bg-amber-500 text-zinc-950 shadow-md shadow-amber-500/30 scale-105'
                  : 'text-zinc-300 hover:text-white hover:bg-zinc-800'
              }`}
            >
              <ShieldAlert className="h-3.5 w-3.5" />
              Human Help (Day 7)
            </button>
          </div>
        </header>
      )}

      <div className="w-full flex-1 flex flex-col items-center justify-center py-6 px-4 relative z-10">
        <AnimatePresence mode="wait">
          {/* Call Analytics Dashboard View */}
          {!isConnected && activeTab === 'analytics' && (
            <motion.div
              key="analytics-view"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              className="w-full max-w-7xl"
            >
              <AnalyticsDashboard />
            </motion.div>
          )}

          {/* Supervisor Escalations Dashboard View */}
          {!isConnected && activeTab === 'escalations' && (
            <motion.div
              key="escalations-view"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              className="w-full max-w-6xl"
            >
              <EscalationsDashboard />
            </motion.div>
          )}

          {/* Welcome & Call Ended View */}
          {!isConnected && activeTab === 'agent' && (
            <MotionWelcomeView
              key="welcome"
              {...VIEW_MOTION_PROPS}
              startButtonText={appConfig.startButtonText}
              onStartCall={handleStartCall}
              displayState={displayState}
              onMicError={handleMicError}
            />
          )}

        {/* Active Session view */}
        {isConnected && (
          <>
            <MotionSessionView
              key="session-view"
              {...VIEW_MOTION_PROPS}
              supportsChatInput={appConfig.supportsChatInput}
              supportsVideoInput={appConfig.supportsVideoInput}
              supportsScreenShare={appConfig.supportsScreenShare}
              isPreConnectBufferEnabled={appConfig.isPreConnectBufferEnabled}
              audioVisualizerType={appConfig.audioVisualizerType}
              audioVisualizerColor={
                resolvedTheme === 'dark'
                  ? appConfig.audioVisualizerColorDark
                  : appConfig.audioVisualizerColor
              }
              audioVisualizerColorShift={appConfig.audioVisualizerColorShift}
              audioVisualizerBarCount={appConfig.audioVisualizerBarCount}
              audioVisualizerGridRowCount={appConfig.audioVisualizerGridRowCount}
              audioVisualizerGridColumnCount={appConfig.audioVisualizerGridColumnCount}
              audioVisualizerRadialBarCount={appConfig.audioVisualizerRadialBarCount}
              audioVisualizerRadialRadius={appConfig.audioVisualizerRadialRadius}
              audioVisualizerWaveLineWidth={appConfig.audioVisualizerWaveLineWidth}
              className="fixed inset-0"
            />
            {/* Live Visual Escalation Card Overlay */}
            <HumanHelpCard />
          </>
        )}
      </AnimatePresence>
      </div>

      {/* Microphone Permission Modal */}
      <MicPermissionModal
        isOpen={micErrorModalOpen}
        onClose={() => setMicErrorModalOpen(false)}
        onRetry={() => {
          setMicErrorModalOpen(false);
          handleStartCall();
        }}
        errorMessage={micErrorMessage}
      />
    </div>
  );
}
