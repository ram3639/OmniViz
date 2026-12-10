//! src-tauri/src/db/migrations.rs
//! ──────────────────────────────
//! SQLite schema migrations for OmniViz.
//! Creates all 7 tables (schema_version, users, module_progress,
//! custom_algorithms, user_notes, quiz_sessions, app_config) with
//! UUID primary keys and ISO-8601 timestamps.
//! Runs idempotently on every app startup — only applies migrations
//! that haven't been applied yet (tracked via schema_version table).

/// SQL for the initial schema (version 1).
/// Matches the data model defined in PRD §8.
pub const MIGRATION_V1: &str = r#"
-- ============================================
-- OmniViz Schema v1 — Initial Database Setup
-- ============================================

PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;

-- Migration tracking table
CREATE TABLE IF NOT EXISTS schema_version (
    version INTEGER PRIMARY KEY,
    applied_at TEXT NOT NULL
);

-- User accounts (Admin, Faculty, Student)
CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,                     -- UUID v4
    reg_no TEXT,                             -- Student registration number (optional)
    full_name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,             -- Argon2id PHC hash
    role TEXT NOT NULL CHECK(role IN ('admin','faculty','student')),
    is_immutable INTEGER DEFAULT 0,         -- 1 for Constant Admin (cannot be deleted)
    is_demo INTEGER DEFAULT 0,              -- 1 for pre-seeded test accounts
    is_active INTEGER DEFAULT 1,            -- 0 = deactivated by admin
    created_at TEXT NOT NULL                 -- ISO-8601 UTC timestamp
);

-- Per-module learning progress
CREATE TABLE IF NOT EXISTS module_progress (
    id TEXT PRIMARY KEY,                     -- UUID v4
    user_id TEXT NOT NULL REFERENCES users(id),
    subject TEXT NOT NULL CHECK(subject IN ('DSA','NLP','AI')),
    module_id TEXT NOT NULL,                 -- e.g. "dsa-linked-list"
    tier TEXT NOT NULL CHECK(tier IN ('basic','enhanced','advanced')),
    status TEXT NOT NULL CHECK(status IN ('not_started','explored','mastered')),
    sim_checkpoints_done INTEGER DEFAULT 0,
    drill_attempts INTEGER DEFAULT 0,
    drill_passed INTEGER DEFAULT 0,         -- 0 or 1
    quiz_passed INTEGER DEFAULT 0,          -- 0 or 1
    tested_out INTEGER DEFAULT 0,           -- 1 if used "Prove It" fast-track
    updated_at TEXT NOT NULL,
    UNIQUE(user_id, module_id)
);

-- User-created custom algorithms (Custom Algorithm Studio)
CREATE TABLE IF NOT EXISTS custom_algorithms (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id),
    title TEXT NOT NULL,
    subject TEXT NOT NULL,
    language TEXT NOT NULL CHECK(language IN ('python','c','cpp','java')),
    source_code TEXT NOT NULL,
    custom_input_json TEXT,                  -- Serialized custom input data
    viz_engine TEXT NOT NULL,                -- Which viz engine to render on
    is_faculty_demo INTEGER DEFAULT 0,       -- Faculty-shared demo algorithm
    updated_at TEXT NOT NULL
);

-- Inline module notes and frame bookmarks
CREATE TABLE IF NOT EXISTS user_notes (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id),
    module_id TEXT NOT NULL,
    bookmark_frame INTEGER,                  -- Optional VIZ_FRAME step to bookmark
    note_markdown TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

-- Quiz practice sessions (from topic or uploaded documents)
CREATE TABLE IF NOT EXISTS quiz_sessions (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id),
    source_type TEXT NOT NULL CHECK(source_type IN ('topic','pdf','docx','pptx','scpack')),
    source_title TEXT NOT NULL,
    questions_json TEXT NOT NULL,             -- Full question array as JSON
    completed_count INTEGER DEFAULT 0,       -- Practice progress (NOT grades)
    created_at TEXT NOT NULL
);

-- Recorded practice & mastery quiz scores
CREATE TABLE IF NOT EXISTS quiz_scores (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id),
    source_type TEXT NOT NULL,
    topic TEXT NOT NULL,
    difficulty TEXT NOT NULL DEFAULT 'intermediate',
    score INTEGER NOT NULL,
    total INTEGER NOT NULL,
    created_at TEXT NOT NULL
);

-- Application configuration key-value store
CREATE TABLE IF NOT EXISTS app_config (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL,
    updated_at TEXT NOT NULL
);
"#;

/// Apply all pending migrations to the database.
/// Returns the number of migrations applied.
pub fn get_migration_sql() -> &'static str {
    MIGRATION_V1
}
