'use client';

import React from 'react';
import { MicrophoneSlash, WarningCircle, ArrowClockwise, ShieldWarning } from '@phosphor-icons/react';
import { Button } from '@/components/ui/button';

interface MicPermissionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onRetry: () => void;
  errorMessage?: string;
}

export function MicPermissionModal({
  isOpen,
  onClose,
  onRetry,
  errorMessage,
}: MicPermissionModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="w-full max-w-md rounded-2xl border border-emerald-500/20 bg-background/95 p-6 shadow-2xl backdrop-blur-md">
        <div className="flex items-center gap-3 border-b border-border pb-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-500/10 text-amber-500 ring-1 ring-amber-500/20">
            <MicrophoneSlash size={28} weight="bold" />
          </div>
          <div>
            <h3 className="text-lg font-semibold tracking-tight text-foreground">
              Microphone Access Blocked
            </h3>
            <p className="text-xs text-muted-foreground">
              FinSaathi needs microphone access to talk with you
            </p>
          </div>
        </div>

        <div className="mt-4 space-y-3 text-sm">
          <div className="rounded-lg bg-amber-500/10 p-3 text-xs text-amber-700 dark:text-amber-300 flex items-start gap-2">
            <WarningCircle size={18} className="mt-0.5 shrink-0 text-amber-500" />
            <div>
              <span className="font-medium">Permission Error: </span>
              {errorMessage || 'Your browser blocked microphone access for this page.'}
            </div>
          </div>

          <div className="space-y-2">
            <p className="font-medium text-xs text-foreground uppercase tracking-wider">
              How to enable microphone access:
            </p>
            <ol className="list-decimal list-inside space-y-1 text-xs text-muted-foreground bg-muted/50 p-3 rounded-lg border border-border/50">
              <li>Click the <strong>Lock 🔒 / Settings</strong> icon next to the URL in your browser bar.</li>
              <li>Find <strong>Microphone</strong> in the permissions menu.</li>
              <li>Change setting to <strong>Allow</strong>.</li>
              <li>Click the <strong>Retry</strong> button below.</li>
            </ol>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-end gap-3 pt-2">
          <Button variant="outline" size="sm" onClick={onClose}>
            Close
          </Button>
          <Button
            size="sm"
            onClick={onRetry}
            className="bg-emerald-600 hover:bg-emerald-700 text-white flex items-center gap-1.5 shadow-md"
          >
            <ArrowClockwise size={16} weight="bold" />
            Retry Permission
          </Button>
        </div>
      </div>
    </div>
  );
}
