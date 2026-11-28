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
//! injected as Tauri managed state. Database access via AppDb (sqlx::SqlitePool).

use crate::auth::argon2_hash::{hash_password, verify_password};
use crate::auth::session::SessionStore;
use crate::db::AppDb;
use serde::{Deserialize, Serialize};
use tauri::State;

/// User data returned to the frontend (never includes password_hash).
#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct UserResponse {
    pub id: String,
    pub full_name: String,
    pub email: String,
    pub role: String,
    pub is_active: bool,
}

/// Login response containing user data and session token.
#[derive(Debug, Serialize, Deserialize)]
pub struct LoginResponse {
    pub user: UserResponse,
    pub session_token: String,
}

/// Internal struct for reading user rows from SQLite.
#[derive(Debug, sqlx::FromRow)]
struct UserRow {
    id: String,
    full_name: String,
    email: String,
    password_hash: String,
    role: String,
    is_active: i32,
}

impl UserRow {
    fn to_response(&self) -> UserResponse {
        UserResponse {
            id: self.id.clone(),
            full_name: self.full_name.clone(),
            email: self.email.clone(),
            role: self.role.clone(),
            is_active: self.is_active != 0,
        }
    }
}

/// Helper: get the AppDb pool reference.
fn get_pool<'a>(db: &'a State<'a, AppDb>) -> &'a sqlx::SqlitePool {
    &db.pool
}

#[tauri::command]
pub async fn login(
    email: String,
    password: String,
    db: State<'_, AppDb>,
    session_store: State<'_, SessionStore>,
) -> Result<LoginResponse, String> {
    let pool = get_pool(&db);

    // Look up user by email
    let user: UserRow = sqlx::query_as(
        "SELECT id, full_name, email, password_hash, role, is_active FROM users WHERE email = ?"
    )
        .bind(&email)
        .fetch_optional(pool)
        .await
        .map_err(|e| format!("Database error: {}", e))?
        .ok_or_else(|| "Invalid email or password".to_string())?;

    // Check if account is active
    if user.is_active == 0 {
        return Err("Account is deactivated. Contact your administrator.".to_string());
    }

    // Verify password against stored Argon2id hash
    if !verify_password(&password, &user.password_hash) {
        return Err("Invalid email or password".to_string());
    }

    // Create session token
    let token = session_store.create_session(&user.id);

    Ok(LoginResponse {
        user: user.to_response(),
        session_token: token,
    })
}

#[tauri::command]
pub async fn register_student(
    full_name: String,
    reg_no: String,
    email: String,
    password: String,
    db: State<'_, AppDb>,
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

    let pool = get_pool(&db);

    // Check email uniqueness
    let existing: Option<(String,)> = sqlx::query_as(
        "SELECT id FROM users WHERE email = ?"
    )
        .bind(&email)
        .fetch_optional(pool)
        .await
        .map_err(|e| format!("Database error: {}", e))?;

    if existing.is_some() {
        return Err("An account with this email already exists".to_string());
    }

    // Hash password and insert
    let password_hash = hash_password(&password)?;
    let id = uuid::Uuid::new_v4().to_string();
    let now = chrono::Utc::now().to_rfc3339();

    sqlx::query(
        "INSERT INTO users (id, reg_no, full_name, email, password_hash, role, is_immutable, is_demo, is_active, created_at) \
         VALUES (?, ?, ?, ?, ?, 'student', 0, 0, 1, ?)"
    )
        .bind(&id)
        .bind(&reg_no)
        .bind(&full_name)
        .bind(&email)
        .bind(&password_hash)
        .bind(&now)
        .execute(pool)
        .await
        .map_err(|e| format!("Failed to create account: {}", e))?;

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
    db: State<'_, AppDb>,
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

    let pool = get_pool(&db);

    // Validate faculty registration code from app_config
    let config_row: Option<(String,)> = sqlx::query_as(
        "SELECT value FROM app_config WHERE key = 'faculty_reg_code'"
    )
        .fetch_optional(pool)
        .await
        .map_err(|e| format!("Database error: {}", e))?;

    let valid_code = config_row
        .map(|r| r.0)
        .unwrap_or_else(|| "OMNIVIZ-FACULTY-2026".to_string());

    if faculty_code != valid_code {
        return Err("Invalid faculty registration code".to_string());
    }

    // Check email uniqueness
    let existing: Option<(String,)> = sqlx::query_as(
        "SELECT id FROM users WHERE email = ?"
    )
        .bind(&email)
        .fetch_optional(pool)
        .await
        .map_err(|e| format!("Database error: {}", e))?;

    if existing.is_some() {
        return Err("An account with this email already exists".to_string());
    }

    // Hash password and insert
    let password_hash = hash_password(&password)?;
    let id = uuid::Uuid::new_v4().to_string();
    let now = chrono::Utc::now().to_rfc3339();

    sqlx::query(
        "INSERT INTO users (id, full_name, email, password_hash, role, is_immutable, is_demo, is_active, created_at) \
         VALUES (?, ?, ?, ?, 'faculty', 0, 0, 1, ?)"
    )
        .bind(&id)
        .bind(&full_name)
        .bind(&email)
        .bind(&password_hash)
        .bind(&now)
        .execute(pool)
        .await
        .map_err(|e| format!("Failed to create account: {}", e))?;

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
    db: State<'_, AppDb>,
    session_store: State<'_, SessionStore>,
) -> Result<UserResponse, String> {
    let user_id = session_store
        .validate_session(&session_token)
        .ok_or_else(|| "Invalid or expired session".to_string())?;

    let pool = get_pool(&db);

    let user: UserRow = sqlx::query_as(
        "SELECT id, full_name, email, password_hash, role, is_active FROM users WHERE id = ?"
    )
        .bind(&user_id)
        .fetch_optional(pool)
        .await
        .map_err(|e| format!("Database error: {}", e))?
        .ok_or_else(|| "User not found".to_string())?;

    Ok(user.to_response())
}
