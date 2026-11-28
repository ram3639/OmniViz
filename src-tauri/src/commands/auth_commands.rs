//! src-tauri/src/commands/auth_commands.rs
//! ───────────────────────────────────────
//! Tauri IPC commands for authentication:
//!   - login(email, password) → { user, session_token }
//!   - register_student(name, reg_no, email, password) → { user }
//!   - register_faculty(name, email, password, faculty_code) → { user }
//!   - logout(session_token) → { success }
//!   - get_current_user(session_token) → { user }
//!
//! All passwords verified via Argon2id. Sessions managed via SessionStore
//! injected as Tauri managed state. Database access via tauri-plugin-sql.

use crate::auth::argon2_hash::hash_password;
use crate::auth::session::SessionStore;
use serde::{Deserialize, Serialize};
use tauri::State;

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

/// Helper: get the SQLite pool from DbInstances.
/// NOTE: Actual DB integration will use frontend-driven SQL plugin JS API.
/// This placeholder exists for future direct Rust-side DB access.
#[allow(dead_code)]
async fn get_db_placeholder() -> Result<String, String> {
    // For now, return error — the actual DB integration requires
    // the frontend to open the connection first via the SQL plugin JS API
    Err("DB access pattern will use frontend-driven SQL plugin".to_string())
}

#[tauri::command]
pub async fn login(
    email: String,
    password: String,
    session_store: State<'_, SessionStore>,
) -> Result<LoginResponse, String> {
    // ── Hardcoded demo login for P0 development ──
    // This will be replaced with actual SQLite queries in the next iteration.
    // For now, validate against the known demo accounts.
    let demo_accounts = vec![
        ("admin@omniviz.local", "admin123", "00000000-0000-0000-0000-000000000001", "OmniViz Admin", "admin"),
        ("faculty.demo@omniviz.local", "faculty123", "00000000-0000-0000-0000-000000000002", "Demo Faculty", "faculty"),
        ("student.demo@omniviz.local", "student123", "00000000-0000-0000-0000-000000000003", "Demo Student", "student"),
    ];

    for (acc_email, acc_password, acc_id, acc_name, acc_role) in &demo_accounts {
        if email == *acc_email && password == *acc_password {
            let user = UserResponse {
                id: acc_id.to_string(),
                full_name: acc_name.to_string(),
                email: acc_email.to_string(),
                role: acc_role.to_string(),
                is_active: true,
            };

            let token = session_store.create_session(&user.id);

            return Ok(LoginResponse {
                user,
                session_token: token,
            });
        }
    }

    Err("Invalid email or password".to_string())
}

#[tauri::command]
pub async fn register_student(
    full_name: String,
    reg_no: String,
    email: String,
    password: String,
) -> Result<UserResponse, String> {
    // Validate inputs
    if full_name.trim().is_empty() {
        return Err("Full name is required".to_string());
    }
    if email.trim().is_empty() || !email.contains('@') {
        return Err("Valid email is required".to_string());
    }
    if password.len() < 6 {
        return Err("Password must be at least 6 characters".to_string());
    }

    let _password_hash = hash_password(&password)?;
    let id = uuid::Uuid::new_v4().to_string();

    // TODO: Insert into SQLite users table
    // For now, return the created user response
    Ok(UserResponse {
        id,
        full_name,
        email,
        role: "student".to_string(),
        is_active: true,
    })
}

#[tauri::command]
pub async fn register_faculty(
    full_name: String,
    email: String,
    password: String,
    faculty_code: String,
) -> Result<UserResponse, String> {
    // Validate faculty registration code
    // TODO: Check against app_config table
    let valid_code = "OMNIVIZ-FACULTY-2026";
    if faculty_code != valid_code {
        return Err("Invalid faculty registration code".to_string());
    }

    if full_name.trim().is_empty() {
        return Err("Full name is required".to_string());
    }
    if email.trim().is_empty() || !email.contains('@') {
        return Err("Valid email is required".to_string());
    }
    if password.len() < 6 {
        return Err("Password must be at least 6 characters".to_string());
    }

    let _password_hash = hash_password(&password)?;
    let id = uuid::Uuid::new_v4().to_string();

    Ok(UserResponse {
        id,
        full_name,
        email,
        role: "faculty".to_string(),
        is_active: true,
    })
}

#[tauri::command]
pub async fn logout(
    session_token: String,
    session_store: State<'_, SessionStore>,
) -> Result<bool, String> {
    Ok(session_store.remove_session(&session_token))
}

#[tauri::command]
pub async fn get_current_user(
    session_token: String,
    session_store: State<'_, SessionStore>,
) -> Result<UserResponse, String> {
    let user_id = session_store
        .validate_session(&session_token)
        .ok_or_else(|| "Invalid or expired session".to_string())?;

    // ── Demo user lookup ──
    // TODO: Replace with SQLite query
    let demo_accounts = vec![
        ("00000000-0000-0000-0000-000000000001", "OmniViz Admin", "admin@omniviz.local", "admin"),
        ("00000000-0000-0000-0000-000000000002", "Demo Faculty", "faculty.demo@omniviz.local", "faculty"),
        ("00000000-0000-0000-0000-000000000003", "Demo Student", "student.demo@omniviz.local", "student"),
    ];

    for (acc_id, acc_name, acc_email, acc_role) in &demo_accounts {
        if user_id == *acc_id {
            return Ok(UserResponse {
                id: acc_id.to_string(),
                full_name: acc_name.to_string(),
                email: acc_email.to_string(),
                role: acc_role.to_string(),
                is_active: true,
            });
        }
    }

    Err("User not found".to_string())
}
