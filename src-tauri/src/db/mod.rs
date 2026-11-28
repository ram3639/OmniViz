//! src-tauri/src/db/mod.rs
//! ───────────────────────
//! SQLite database module for OmniViz.
//! Manages the database connection, runs schema migrations on startup,
//! and seeds demo accounts + default configuration values on first launch.
//! Uses WAL journal mode for concurrent read performance.
//! All tables use UUID primary keys and ISO-8601 timestamps for future sync.

pub mod migrations;
pub mod seed;
