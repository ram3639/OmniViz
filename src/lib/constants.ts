/**
 * src/lib/constants.ts
 * ────────────────────
 * App-wide constant values for OmniViz.
 * Includes role names, mastery thresholds, default limits,
 * and animation configuration values.
 */

/** User roles */
export const ROLES = {
  ADMIN: 'admin',
  FACULTY: 'faculty',
  STUDENT: 'student',
} as const;

/** Mastery status values */
export const MASTERY_STATUS = {
  NOT_STARTED: 'not_started',
  EXPLORED: 'explored',
  MASTERED: 'mastered',
} as const;

/** Subject identifiers */
export const SUBJECTS = {
  DSA: 'DSA',
  NLP: 'NLP',
  AI: 'AI',
} as const;

/** Module tier levels */
export const TIERS = {
  BASIC: 'basic',
  ENHANCED: 'enhanced',
  ADVANCED: 'advanced',
} as const;

/** Supported programming languages */
export const LANGUAGES = ['python', 'c', 'cpp', 'java'] as const;

/** Effort-gated hint unlock thresholds */
export const HINT_THRESHOLDS = {
  VISUAL_TRACE: 1,    // After 1 failed attempt
  AI_NUDGE: 2,        // After 2 failed attempts
  SCAFFOLD: 3,        // After 3 failed attempts
  FULL_SOLUTION: 4,   // After 4+ failed attempts
} as const;

/** Core mastery target percentage */
export const CORE_MASTERY_TARGET = 70;

/** Animation defaults */
export const ANIMATION = {
  DEFAULT_FPS: 60,
  LOW_SPEC_FPS: 30,
  SPEED_OPTIONS: [0.25, 0.5, 1, 2, 4],
  DEFAULT_SPEED: 1,
} as const;

/** Sandbox execution limits */
export const SANDBOX = {
  DEFAULT_TIMEOUT_SEC: 3,
  MAX_VIZ_FRAMES: 5000,
  MAX_STDOUT_BYTES: 2 * 1024 * 1024, // 2MB
  JAVA_MAX_HEAP: '256m',
} as const;

/** LLM configuration */
export const LLM = {
  IDLE_TIMEOUT_SEC: 300,  // 5 minutes
  DEFAULT_CTX_SIZE: 4096,
  LOW_SPEC_CTX_SIZE: 2048,
  DEFAULT_TEMPERATURE: 0.7,
  QUIZ_TEMPERATURE: 0.3,
} as const;
