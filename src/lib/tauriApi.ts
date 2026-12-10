/**
 * src/lib/tauriApi.ts
 * ───────────────────
 * Typed wrappers for Tauri invoke() calls across auth, progress, sandbox,
 * AI engine, and admin oversight.
 */

import { invoke } from '@tauri-apps/api/core';

export interface UserResponse {
  id: string;
  reg_no: string | null;
  full_name: string;
  email: string;
  role: 'admin' | 'faculty' | 'student';
  is_active: boolean;
}

export interface LoginResponse {
  user: UserResponse;
  session_token: string;
}

export interface EmployeeKeyInfo {
  key: string;
  generated_at: string;
  expires_at: string;
  seconds_remaining: number;
}

export const authApi = {
  login: (identifier: string, password: string) =>
    invoke<LoginResponse>('login', { identifier, password }),

  registerStudent: (fullName: string, studentId: string, password: string) =>
    invoke<UserResponse>('register_student', { fullName, studentId, password }),

  registerEmployee: (fullName: string, employeeId: string, password: string, adminKey: string) =>
    invoke<UserResponse>('register_employee', { fullName, employeeId, password, adminKey }),

  changePassword: (sessionToken: string, currentPassword: string, newPassword: string) =>
    invoke<boolean>('change_password', { sessionToken, currentPassword, newPassword }),

  logout: (sessionToken: string) =>
    invoke<boolean>('logout', { sessionToken }),

  getCurrentUser: (sessionToken: string) =>
    invoke<UserResponse>('get_current_user', { sessionToken }),
};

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

export interface QuizScoreRecord {
  id: string;
  user_id: string;
  source_type: string;
  topic: string;
  difficulty: string;
  score: number;
  total: number;
  created_at: string;
}

export const progressApi = {
  getAllProgress: (userId: string) =>
    invoke<ModuleProgress[]>('get_all_progress', { userId }),

  markExplored: (userId: string, moduleId: string, subject?: string, tier?: string) =>
    invoke<void>('mark_explored', { userId, moduleId, subject, tier }),

  markMastered: (userId: string, moduleId: string, subject?: string, tier?: string) =>
    invoke<void>('mark_mastered', { userId, moduleId, subject, tier }),

  recordDrillAttempt: (userId: string, moduleId: string, passed?: boolean, subject?: string, tier?: string) =>
    invoke<{ attempts: number; passed: number }>('record_drill_attempt', {
      userId,
      moduleId,
      passed,
      subject,
      tier,
    }),

  recordQuizScore: (
    userId: string,
    sourceType: string,
    topic: string,
    difficulty: string,
    score: number,
    total: number
  ) =>
    invoke<QuizScoreRecord>('record_quiz_score', {
      userId,
      sourceType,
      topic,
      difficulty,
      score,
      total,
    }),

  getUserScores: (userId: string) =>
    invoke<QuizScoreRecord[]>('get_user_scores', { userId }),

  resetUserProgress: (sessionToken: string, targetUserId: string) =>
    invoke<boolean>('reset_user_progress', { sessionToken, targetUserId }),
};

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

export const aiApi = {
  chat: (messages: unknown[], systemPrompt?: string, temperature?: number) =>
    invoke<string>('ai_chat', { messages, systemPrompt, temperature }),

  generateQuiz: (
    chunks: string[],
    numQuestions: number,
    coveredConcepts: string[],
    difficulty?: string
  ) =>
    invoke<unknown>('ai_generate_quiz', { chunks, numQuestions, coveredConcepts, difficulty }),

  injectViz: (sourceCode: string, language: string) =>
    invoke<string>('ai_inject_viz', { sourceCode, language }),

  tutorHint: (moduleId: string, errorContext: string, attemptNum: number) =>
    invoke<string>('ai_tutor_hint', { moduleId, errorContext, attemptNum }),

  proveIt: (moduleId: string) =>
    invoke<unknown>('ai_prove_it', { moduleId }),

  status: () => invoke<unknown>('ai_status'),
  start: (modelFilename?: string) => invoke<unknown>('ai_start', { modelFilename }),
  stop: (modelFilename?: string) => invoke<unknown>('ai_stop', { modelFilename }),
  getRecommendedModels: () => invoke<unknown[]>('get_recommended_models'),
  listInstalledModels: () => invoke<unknown[]>('list_installed_models'),
  installModelFromCatalog: (filename: string, downloadUrl: string) =>
    invoke<unknown>('install_model_from_catalog', { filename, downloadUrl }),
  cancelModelDownload: () => invoke<boolean>('cancel_model_download'),
  installLlamaRuntime: () => invoke<unknown>('install_llama_runtime'),
  deleteInstalledModel: (filename: string) =>
    invoke<boolean>('delete_installed_model', { filename }),
  extractDocumentText: (fileBytes: number[], filename: string) =>
    invoke<string>('extract_document_text', { fileBytes, filename }),
};
