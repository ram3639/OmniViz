//! src-tauri/src/auth/mod.rs
//! ─────────────────────────
//! Authentication & authorization module for OmniViz.
//! Handles Argon2id password hashing, session token lifecycle,
//! and role-based access control (Admin / Faculty / Student).
//! Passwords are never stored in plaintext — only Argon2id hashes.
//! Session tokens are UUID v4 strings stored in an in-memory HashMap.

pub mod argon2_hash;
pub mod session;
