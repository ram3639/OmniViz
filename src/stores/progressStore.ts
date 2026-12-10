/**
 * src/stores/progressStore.ts
 * ───────────────────────────
 * Zustand store managing module progress for the current user.
 * Tracks per-module status (not_started / explored / mastered),
 * sim checkpoints, drill attempts, quiz results, and test-out flags.
 * Computes 70% Core Mastery percentage per subject.
 * Syncs state bidirectionally with SQLite via Tauri commands.
 */

import { create } from 'zustand';
import type { ModuleProgress } from '../lib/tauriApi';
import { getCoreModuleCount } from '../lib/moduleRegistry';

interface ProgressState {
  /** All module progress records for the current user */
  modules: ModuleProgress[];
  /** Whether progress data is being loaded */
  isLoading: boolean;

  // Actions
  setModules: (modules: ModuleProgress[]) => void;
  updateModule: (moduleId: string, updates: Partial<ModuleProgress>) => void;
  setLoading: (loading: boolean) => void;

  // Computed
  getModuleProgress: (moduleId: string) => ModuleProgress | undefined;
  computeCoreMastery: (subject: string) => number;
  getSubjectModules: (subject: string) => ModuleProgress[];
}

export const useProgressStore = create<ProgressState>((set, get) => ({
  modules: [],
  isLoading: true,

  setModules: (modules) => set({ modules, isLoading: false }),

  updateModule: (moduleId, updates) =>
    set((state) => ({
      modules: state.modules.map((m) =>
        m.module_id === moduleId ? { ...m, ...updates } : m
      ),
    })),

  setLoading: (loading) => set({ isLoading: loading }),

  getModuleProgress: (moduleId) =>
    get().modules.find((m) => m.module_id === moduleId),

  /**
   * Compute 70% Core Mastery for a subject.
   * Core = basic + enhanced tiers only.
   * Percentage = mastered core modules / total core modules × 100
   */
  computeCoreMastery: (subject) => {
    const totalCore = getCoreModuleCount(subject as 'DSA' | 'NLP' | 'AI');
    if (totalCore === 0) return 0;
    const mastered = get().modules.filter(
      (m) =>
        m.subject === subject &&
        (m.tier === 'basic' || m.tier === 'enhanced') &&
        m.status === 'mastered'
    ).length;
    return Math.min(100, Math.round((mastered / totalCore) * 100));
  },

  getSubjectModules: (subject) =>
    get().modules.filter((m) => m.subject === subject),
}));
