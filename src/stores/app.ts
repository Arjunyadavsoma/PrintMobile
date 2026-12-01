/**
 * App-level UI state: boot progress, onboarding flag, API configuration
 * state. Kept as a small plain store (zustand) so navigation decisions
 * stay reactive without prop drilling.
 */
import {create} from 'zustand';

export interface AppState {
  booting: boolean;
  onboardingComplete: boolean;
  apiConfigured: boolean;
  setBooting(booting: boolean): void;
  setOnboardingComplete(complete: boolean): void;
  setApiConfigured(configured: boolean): void;
}

export const useAppStore = create<AppState>()(set => ({
  booting: true,
  onboardingComplete: false,
  apiConfigured: false,
  setBooting: booting => set({booting}),
  setOnboardingComplete: complete => set({onboardingComplete: complete}),
  setApiConfigured: configured => set({apiConfigured: configured}),
}));
