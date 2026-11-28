/**
 * src/stores/authStore.ts
 * ───────────────────────
 * Zustand store managing authentication state.
 * Handles login/logout via Tauri commands, persists session token
 * in memory, and provides role-checking helpers for conditional UI.
 */

import { create } from 'zustand';
import { invoke } from '@tauri-apps/api/core';

export interface UserResponse {
  id: string;
  full_name: string;
  email: string;
  role: 'admin' | 'faculty' | 'student';
  is_active: boolean;
}

interface LoginResponse {
  user: UserResponse;
  session_token: string;
}

interface AuthState {
  user: UserResponse | null;
  sessionToken: string | null;
  isLoading: boolean;
  error: string | null;

  login: (email: string, password: string) => Promise<void>;
  registerStudent: (fullName: string, regNo: string, email: string, password: string) => Promise<void>;
  registerFaculty: (fullName: string, email: string, password: string, facultyCode: string) => Promise<void>;
  logout: () => Promise<void>;
  clearError: () => void;
  setLoading: (loading: boolean) => void;

  isAdmin: () => boolean;
  isFaculty: () => boolean;
  isStudent: () => boolean;
  isAuthenticated: () => boolean;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  sessionToken: null,
  isLoading: false,
  error: null,

  login: async (email, password) => {
    set({ isLoading: true, error: null });
    try {
      const response = await invoke<LoginResponse>('login', { email, password });
      set({
        user: response.user,
        sessionToken: response.session_token,
        isLoading: false,
        error: null,
      });
    } catch (err) {
      set({ isLoading: false, error: String(err) });
      throw err;
    }
  },

  registerStudent: async (fullName, regNo, email, password) => {
    set({ isLoading: true, error: null });
    try {
      await invoke<UserResponse>('register_student', {
        fullName, regNo, email, password,
      });
      set({ isLoading: false, error: null });
    } catch (err) {
      set({ isLoading: false, error: String(err) });
      throw err;
    }
  },

  registerFaculty: async (fullName, email, password, facultyCode) => {
    set({ isLoading: true, error: null });
    try {
      await invoke<UserResponse>('register_faculty', {
        fullName, email, password, facultyCode,
      });
      set({ isLoading: false, error: null });
    } catch (err) {
      set({ isLoading: false, error: String(err) });
      throw err;
    }
  },

  logout: async () => {
    const token = get().sessionToken;
    if (token) {
      try {
        await invoke('logout', { sessionToken: token });
      } catch {
        // Ignore logout errors — clear local state regardless
      }
    }
    set({ user: null, sessionToken: null, error: null });
  },

  clearError: () => set({ error: null }),
  setLoading: (loading) => set({ isLoading: loading }),

  isAdmin: () => get().user?.role === 'admin',
  isFaculty: () => get().user?.role === 'faculty',
  isStudent: () => get().user?.role === 'student',
  isAuthenticated: () => get().user !== null && get().sessionToken !== null,
}));
