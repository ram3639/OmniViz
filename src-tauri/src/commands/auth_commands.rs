//! src-tauri/src/commands/auth_commands.rs
//! ───────────────────────────────────────
//! Tauri IPC commands for authentication:
//!   - login(email, password) → { user, session_token }
//!   - register_student(name, reg_no, email, password) → { user }
//!   - register_faculty(name, email, password, faculty_code) → { user }
//!   - logout(session_token) → { success }
//!   - get_current_user(session_token) → { user }
//!
//! Faculty registration validates the code from app_config.
//! All passwords are verified via Argon2id.

use serde::{Deserialize, Serialize};

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct UserResponse {
    pub id: String,
    pub full_name: String,
    pub email: String,
    pub role: String,
    pub is_active: bool,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct LoginResponse {
    pub user: UserResponse,
    pub session_token: String,
}

#[tauri::command]
pub async fn login(email: String, password: String) -> Result<LoginResponse, String> {
    // TODO: Look up user by email, verify password, create session
    Err("Not implemented yet".to_string())
}

#[tauri::command]
pub async fn register_student(
    full_name: String,
    reg_no: String,
    email: String,
    password: String,
) -> Result<UserResponse, String> {
    // TODO: Validate uniqueness, hash password, insert user
    Err("Not implemented yet".to_string())
}

#[tauri::command]
pub async fn register_faculty(
    full_name: String,
    email: String,
    password: String,
    faculty_code: String,
) -> Result<UserResponse, String> {
    // TODO: Validate faculty code from app_config, create faculty account
    Err("Not implemented yet".to_string())
}

#[tauri::command]
pub async fn logout(session_token: String) -> Result<bool, String> {
    // TODO: Remove session from SessionStore
    Err("Not implemented yet".to_string())
}

#[tauri::command]
pub async fn get_current_user(session_token: String) -> Result<UserResponse, String> {
    // TODO: Validate token, return user data
    Err("Not implemented yet".to_string())
}
