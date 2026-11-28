/**
 * src/lib/tauriApi.ts
 * ───────────────────
 * Typed wrappers for Tauri invoke() calls.
 * Provides type-safe frontend functions for every Rust command,
 * organized by domain (auth, progress, sandbox, ai, algo, notes, admin).
 * All functions return Promises and handle error extraction.
 */

import { invoke } from '@tauri-apps/api/core';

// ── Auth Commands ──

export interface UserResponse {
  id: string;
  full_name: string;
  email: string;
  role: 'admin' | 'faculty' | 'student';
  is_active: boolean;
}

export interface LoginResponse {
  user: UserResponse;
  session_token: string;
}

export const authApi = {
  login: (email: string, password: string) =>
    invoke<LoginResponse>('login', { email, password }),

  registerStudent: (fullName: string, regNo: string, email: string, password: string) =>
    invoke<UserResponse>('register_student', { fullName, regNo, email, password }),

  registerFaculty: (fullName: string, email: string, password: string, facultyCode: string) =>
    invoke<UserResponse>('register_faculty', { fullName, email, password, facultyCode }),

  logout: (sessionToken: string) =>
    invoke<boolean>('logout', { sessionToken }),

  getCurrentUser: (sessionToken: string) =>
    invoke<UserResponse>('get_current_user', { sessionToken }),
};

// ── Progress Commands ──

export interface ModuleProgress {
  id: string;
  user_id: string;
  subject: string;
  module_id: string;
  tier: string;
  status: 'not_started' | 'explored' | 'mastered';
  sim_checkpoints_done: number;
  drill_attempts: number;
  drill_passed: number;
  quiz_passed: number;
  tested_out: number;
}

export const progressApi = {
  getAllProgress: (userId: string) =>
    invoke<ModuleProgress[]>('get_all_progress', { userId }),

  markExplored: (userId: string, moduleId: string) =>
    invoke<void>('mark_explored', { userId, moduleId }),

  markMastered: (userId: string, moduleId: string) =>
    invoke<void>('mark_mastered', { userId, moduleId }),

  recordDrillAttempt: (userId: string, moduleId: string) =>
    invoke<{ attempts: number; passed: boolean }>('record_drill_attempt', { userId, moduleId }),
};

// ── Sandbox Commands ──

export interface ExecutionResult {
  stdout: string;
  stderr: string;
  viz_frames: Record<string, unknown>[];
  exit_code: number;
  timed_out: boolean;
  duration_ms: number;
}

export const sandboxApi = {
  runCode: (language: string, sourceCode: string, stdinInput?: string) =>
    invoke<ExecutionResult>('run_code', { language, sourceCode, stdinInput }),

  runCodeWithViz: (language: string, sourceCode: string, stdinInput?: string) =>
    invoke<ExecutionResult>('run_code_with_viz', { language, sourceCode, stdinInput }),

  checkRuntimeAvailable: (language: string) =>
    invoke<boolean>('check_runtime_available', { language }),
};

// ── AI Commands ──

export const aiApi = {
  chat: (messages: unknown[], systemPrompt?: string, temperature?: number) =>
    invoke<string>('ai_chat', { messages, systemPrompt, temperature }),

  generateQuiz: (chunks: string[], numQuestions: number, coveredConcepts: string[]) =>
    invoke<unknown>('ai_generate_quiz', { chunks, numQuestions, coveredConcepts }),

  injectViz: (sourceCode: string, language: string) =>
    invoke<string>('ai_inject_viz', { sourceCode, language }),

  tutorHint: (moduleId: string, errorContext: string, attemptNum: number) =>
    invoke<string>('ai_tutor_hint', { moduleId, errorContext, attemptNum }),

  proveIt: (moduleId: string) =>
    invoke<unknown>('ai_prove_it', { moduleId }),

  status: () => invoke<unknown>('ai_status'),
  start: () => invoke<unknown>('ai_start'),
  stop: () => invoke<unknown>('ai_stop'),
};
