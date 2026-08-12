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
import { Phone, ShieldAlert } from 'lucide-react';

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
  const [activeTab, setActiveTab] = useState<'agent' | 'dashboard'>('agent');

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
    <>
      {/* Top Header Mode Toggle */}
      {!isConnected && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-40 flex items-center gap-1 bg-background/80 backdrop-blur-md p-1.5 rounded-full border border-border shadow-lg">
          <button
            onClick={() => setActiveTab('agent')}
            className={`flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-semibold transition ${
              activeTab === 'agent'
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <Phone className="h-3.5 w-3.5" />
            Voice Assistant
          </button>
          <button
            onClick={() => setActiveTab('dashboard')}
            className={`flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-semibold transition ${
              activeTab === 'dashboard'
                ? 'bg-amber-500 text-white shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <ShieldAlert className="h-3.5 w-3.5" />
            Human Help Center (Day 7)
          </button>
        </div>
      )}

      <AnimatePresence mode="wait">
        {/* Supervisor Escalations Dashboard View */}
        {!isConnected && activeTab === 'dashboard' && (
          <motion.div
            key="dashboard-view"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            className="w-full pt-16 pb-8"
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
    </>
  );

}
