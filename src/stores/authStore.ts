/**
 * src/stores/authStore.ts
 * ───────────────────────
 * Zustand store managing Student/Employee ID authentication state.
 * Supports login by Student/Employee ID, Student/Employee registration
 * (Employee registration verified via 24h rotating Admin Key), and
 * password updates for logged-in users.
 */

import { create } from 'zustand';
import { invoke } from '@tauri-apps/api/core';
import type { UserResponse, LoginResponse } from '../lib/tauriApi';

interface AuthState {
  user: UserResponse | null;
  sessionToken: string | null;
  isLoading: boolean;
  error: string | null;

  login: (identifier: string, password: string) => Promise<void>;
  registerStudent: (fullName: string, studentId: string, password: string) => Promise<void>;
  registerEmployee: (fullName: string, employeeId: string, password: string, adminKey: string) => Promise<void>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<void>;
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

  login: async (identifier, password) => {
    set({ isLoading: true, error: null });
    try {
      const response = await invoke<LoginResponse>('login', { identifier, password });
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

  registerStudent: async (fullName, studentId, password) => {
    set({ isLoading: true, error: null });
    try {
      await invoke<UserResponse>('register_student', {
        fullName,
        studentId,
        password,
      });
      set({ isLoading: false, error: null });
    } catch (err) {
      set({ isLoading: false, error: String(err) });
      throw err;
    }
  },

  registerEmployee: async (fullName, employeeId, password, adminKey) => {
    set({ isLoading: true, error: null });
    try {
      await invoke<UserResponse>('register_employee', {
        fullName,
        employeeId,
        password,
        adminKey,
      });
      set({ isLoading: false, error: null });
    } catch (err) {
      set({ isLoading: false, error: String(err) });
      throw err;
    }
  },

  changePassword: async (currentPassword, newPassword) => {
    const token = get().sessionToken;
    if (!token) throw new Error('Not signed in');
    await invoke<boolean>('change_password', {
      sessionToken: token,
      currentPassword,
      newPassword,
    });
  },

  logout: async () => {
    const token = get().sessionToken;
    if (token) {
      try {
        await invoke('logout', { sessionToken: token });
      } catch {
        // Ignore logout errors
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
