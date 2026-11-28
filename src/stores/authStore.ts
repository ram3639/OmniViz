/**
 * src/stores/authStore.ts
 * ───────────────────────
 * Zustand store managing authentication state.
 * Tracks the current user session, login/logout actions,
 * and session token persistence. Exposes role-checking helpers
 * (isAdmin, isFaculty, isStudent) for conditional UI rendering.
 */

import { create } from 'zustand';
import type { UserResponse } from '../lib/tauriApi';

interface AuthState {
  /** Currently authenticated user, or null */
  user: UserResponse | null;
  /** Active session token */
  sessionToken: string | null;
  /** Whether authentication is being checked */
  isLoading: boolean;

  // Actions
  setUser: (user: UserResponse, token: string) => void;
  clearUser: () => void;
  setLoading: (loading: boolean) => void;

  // Computed helpers
  isAdmin: () => boolean;
  isFaculty: () => boolean;
  isStudent: () => boolean;
  isAuthenticated: () => boolean;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  sessionToken: null,
  isLoading: true,

  setUser: (user, token) => set({ user, sessionToken: token, isLoading: false }),
  clearUser: () => set({ user: null, sessionToken: null, isLoading: false }),
  setLoading: (loading) => set({ isLoading: loading }),

  isAdmin: () => get().user?.role === 'admin',
  isFaculty: () => get().user?.role === 'faculty',
  isStudent: () => get().user?.role === 'student',
  isAuthenticated: () => get().user !== null && get().sessionToken !== null,
}));
