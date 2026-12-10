//! src-tauri/src/auth/session.rs
//! ─────────────────────────────
//! Session token lifecycle management.
//! Generates UUID v4 tokens on successful login, stores active sessions
//! in an in-memory concurrent HashMap (token → user_id), and validates
//! tokens on every Tauri command invocation via `validate_session()`.
//!
//! Design notes:
//!   - In-memory sessions mean logout on app restart (acceptable for P0)
//!   - Future: persist to Windows Credential Manager via `keyring` crate
//!   - Thread-safe via `std::sync::Mutex<HashMap>` wrapped in Tauri State

use std::collections::HashMap;
use std::sync::Mutex;

/// Thread-safe session store managed as Tauri application state.
/// Maps session tokens (UUID strings) to user IDs.
pub struct SessionStore {
    sessions: Mutex<HashMap<String, String>>,
}

impl SessionStore {
    /// Create a new empty session store.
    pub fn new() -> Self {
        Self {
            sessions: Mutex::new(HashMap::new()),
        }
    }

    /// Create a new session for a user. Returns the session token.
    pub fn create_session(&self, user_id: &str) -> String {
        let token = uuid::Uuid::new_v4().to_string();
        let mut sessions = self.sessions.lock().unwrap();
        sessions.insert(token.clone(), user_id.to_string());
        token
    }

    /// Validate a session token. Returns the user_id if valid.
    pub fn validate_session(&self, token: &str) -> Option<String> {
        let sessions = self.sessions.lock().unwrap();
        sessions.get(token).cloned()
    }

    /// Remove a session (logout).
    pub fn remove_session(&self, token: &str) -> bool {
        let mut sessions = self.sessions.lock().unwrap();
        sessions.remove(token).is_some()
    }

    /// Remove all sessions for a specific user (force logout).
    #[allow(dead_code)]
    pub fn remove_user_sessions(&self, user_id: &str) {
        let mut sessions = self.sessions.lock().unwrap();
        sessions.retain(|_, uid| uid != user_id);
    }
}

impl Default for SessionStore {
    fn default() -> Self {
        Self::new()
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_session_lifecycle() {
        let store = SessionStore::new();
        let token = store.create_session("user-123");

        assert_eq!(store.validate_session(&token), Some("user-123".to_string()));
        assert!(store.remove_session(&token));
        assert_eq!(store.validate_session(&token), None);
    }
}
