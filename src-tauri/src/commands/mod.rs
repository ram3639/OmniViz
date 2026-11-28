//! src-tauri/src/commands/mod.rs
//! ─────────────────────────────
//! All Tauri IPC command handlers exposed to the React frontend.
//! Each sub-module groups related commands by domain:
//!   - auth_commands:     Login, register, logout, session validation
//!   - progress_commands: Module progress CRUD and mastery tracking
//!   - sandbox_commands:  Code execution in sandboxed environments
//!   - ai_commands:       LLM chat, quiz generation, viz injection
//!   - algo_commands:     Custom algorithm CRUD
//!   - notes_commands:    Inline notes and frame bookmarks CRUD
//!   - admin_commands:    User management, config, backup/restore

pub mod auth_commands;
pub mod progress_commands;
pub mod sandbox_commands;
pub mod ai_commands;
pub mod algo_commands;
pub mod notes_commands;
pub mod admin_commands;
