// lib/auth/session-manager.ts
'use client';

import { create } from 'zustand';
import type { Session } from '@/types/auth.types';

interface SessionState {
  showSessionsPopup: boolean;
  sessions: Session[] | any;
  isRetrying: boolean;
  pendingRequest: (() => Promise<any>) | null;
  tempToken: string | null;
  triggeredFrom: 'login' | 'app' | null; // Track where popup was triggered from
  
  setShowSessionsPopup: (show: boolean) => void;
  setSessions: (sessions: Session[]) => void;
  setIsRetrying: (retrying: boolean) => void;
  setPendingRequest: (request: (() => Promise<any>) | null) => void;
  setTempToken: (token: string | null) => void;
  setTriggeredFrom: (from: 'login' | 'app' | null) => void;
  reset: () => void;
}

export const useSessionStore = create<SessionState>((set) => ({
  showSessionsPopup: false,
  sessions: [],
  isRetrying: false,
  pendingRequest: null,
  tempToken: null,
  triggeredFrom: null,
  
  setShowSessionsPopup: (show) => set({ showSessionsPopup: show }),
  setSessions: (sessions) => set({ sessions }),
  setIsRetrying: (retrying) => set({ isRetrying: retrying }),
  setPendingRequest: (request) => set({ pendingRequest: request }),
  setTempToken: (token) => set({ tempToken: token }),
  setTriggeredFrom: (from) => set({ triggeredFrom: from }),
  reset: () => set({ 
    showSessionsPopup: false, 
    sessions: [], 
    isRetrying: false,
    pendingRequest: null,
    tempToken: null,
    triggeredFrom: null
  }),
}));