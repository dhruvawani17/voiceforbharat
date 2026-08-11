'use client';

import React, { useState, useEffect } from 'react';
import { useTheme } from 'next-themes';
import { AnimatePresence, motion } from 'motion/react';
import { useSessionContext } from '@livekit/components-react';
import type { AppConfig } from '@/app-config';
import { AgentSessionView_01 } from '@/components/agents-ui/blocks/agent-session-view-01';
import { OutboundCallCard } from '@/components/app/outbound-call-card';

const MotionOutboundView = motion.create('div');
const MotionSessionView = motion.create(AgentSessionView_01);

const VIEW_MOTION_PROPS = {
  variants: {
    visible: { opacity: 1 },
    hidden: { opacity: 0 },
  },
  initial: 'hidden',
  animate: 'visible',
  exit: 'hidden',
  transition: { duration: 0.5, ease: 'linear' },
};

interface PhoneViewControllerProps {
  appConfig: AppConfig;
}

export function PhoneViewController({ appConfig }: PhoneViewControllerProps) {
  const { isConnected, start } = useSessionContext();
  const { resolvedTheme } = useTheme();

  const [, setIsConnecting] = useState(false);
  const [, setHasEnded] = useState(false);
  const [wasConnectedOnce, setWasConnectedOnce] = useState(false);

  useEffect(() => {
    if (isConnected) {
      setIsConnecting(false);
      setWasConnectedOnce(true);
    } else if (wasConnectedOnce && !isConnected) {
      setHasEnded(true);
    }
  }, [isConnected, wasConnectedOnce]);

  const handleStartOutbound = async (details: any) => {
    setHasEnded(false);
    setIsConnecting(true);
    try {
      if (details?.connectionDetails) {
        await start(details.connectionDetails);
      } else {
        await start();
      }
    } catch (err) {
      console.error('Failed to start outbound call session:', err);
      setIsConnecting(false);
    }
  };

  return (
    <>
      <AnimatePresence mode="wait">
        {!isConnected && (
          <MotionOutboundView
            key="outbound-dashboard"
            {...VIEW_MOTION_PROPS}
            className="w-full max-w-2xl px-4 mx-auto py-8"
          >
            <OutboundCallCard onStartOutboundCall={handleStartOutbound} />
          </MotionOutboundView>
        )}

        {isConnected && (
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
        )}
      </AnimatePresence>
    </>
  );
}
