//! src-tauri/src/commands/auth_commands.rs
//! ───────────────────────────────────────
//! Tauri IPC commands for ID-based authentication:
//!   - login(identifier, password) -> { user, session_token }
//!   - register_student(full_name, student_id, password) -> { user }
//!   - register_employee(full_name, employee_id, password, admin_key) -> { user }
//!   - change_password(session_token, current_password, new_password) -> bool
//!   - logout(session_token) -> bool
//!   - get_current_user(session_token) -> { user }
//!
//! Uses Student ID / Employee ID (`reg_no`) as the primary login identifier
//! (still accepts legacy emails). Employee registration requires a 24-hour
//! rotating key managed by the Admin.

use crate::auth::argon2_hash::{hash_password, verify_password};
use crate::auth::session::SessionStore;
use crate::db::AppDb;
use rand::Rng;
use serde::{Deserialize, Serialize};
use tauri::State;

const KEY_CHARS: &[u8] = b"ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

/// User data returned to the frontend (never includes password_hash).
#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct UserResponse {
    pub id: String,
    pub reg_no: Option<String>,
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

/// Active 24-hour employee registration key metadata.
#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct EmployeeKeyInfo {
    pub key: String,
    pub generated_at: String,
    pub expires_at: String,
    pub seconds_remaining: i64,
}

/// Internal struct for reading user rows from SQLite.
#[derive(Debug, sqlx::FromRow)]
struct UserRow {
    id: String,
    reg_no: Option<String>,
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
            reg_no: self.reg_no.clone(),
            full_name: self.full_name.clone(),
            email: self.email.clone(),
            role: self.role.clone(),
            is_active: self.is_active != 0,
        }
    }
}

fn get_pool<'a>(db: &'a State<'a, AppDb>) -> &'a sqlx::SqlitePool {
    &db.pool
}

fn generate_random_key() -> String {
    let mut rng = rand::thread_rng();
    let suffix: String = (0..8)
        .map(|_| KEY_CHARS[rng.gen_range(0..KEY_CHARS.len())] as char)
        .collect();
    format!("OMNI-{}", suffix)
}

/// Retrieve the active 24h employee registration key, rotating automatically every 24 hours.
pub async fn get_or_rotate_employee_key(
    pool: &sqlx::SqlitePool,
    force_rotate: bool,
) -> Result<EmployeeKeyInfo, String> {
    let now = chrono::Utc::now();

    let key_row: Option<(String,)> =
        sqlx::query_as("SELECT value FROM app_config WHERE key = 'employee_reg_key'")
            .fetch_optional(pool)
            .await
            .map_err(|e| format!("Database error: {}", e))?;

    let ts_row: Option<(String,)> = sqlx::query_as(
        "SELECT value FROM app_config WHERE key = 'employee_reg_key_generated_at'",
    )
    .fetch_optional(pool)
    .await
    .map_err(|e| format!("Database error: {}", e))?;

    let existing_valid = if !force_rotate {
        if let (Some((k,)), Some((ts_str,))) = (&key_row, &ts_row) {
            if let Ok(parsed) = chrono::DateTime::parse_from_rfc3339(ts_str) {
                let gen_utc = parsed.with_timezone(&chrono::Utc);
                let expires_utc = gen_utc + chrono::Duration::hours(24);
                let remaining = (expires_utc - now).num_seconds();
                if remaining > 0 && !k.trim().is_empty() {
                    Some(EmployeeKeyInfo {
                        key: k.clone(),
                        generated_at: gen_utc.to_rfc3339(),
                        expires_at: expires_utc.to_rfc3339(),
                        seconds_remaining: remaining,
                    })
                } else {
                    None
                }
            } else {
                None
            }
        } else {
            None
        }
    } else {
        None
    };

    if let Some(info) = existing_valid {
        return Ok(info);
    }

    let new_key = generate_random_key();
    let now_str = now.to_rfc3339();
    let expires_str = (now + chrono::Duration::hours(24)).to_rfc3339();

    for (cfg_k, cfg_v) in [
        ("employee_reg_key", new_key.as_str()),
        ("employee_reg_key_generated_at", now_str.as_str()),
    ] {
        sqlx::query(
            "INSERT INTO app_config (key, value, updated_at) VALUES (?, ?, ?) \
             ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at",
        )
        .bind(cfg_k)
        .bind(cfg_v)
        .bind(&now_str)
        .execute(pool)
        .await
        .map_err(|e| format!("Failed to persist employee key: {}", e))?;
    }

    Ok(EmployeeKeyInfo {
        key: new_key,
        generated_at: now_str,
        expires_at: expires_str,
        seconds_remaining: 24 * 3600,
    })
}

fn sanitize_id_for_email(id: &str, prefix: &str) -> String {
    let cleaned: String = id
        .trim()
        .to_lowercase()
        .chars()
        .map(|c| if c.is_ascii_alphanumeric() { c } else { '.' })
        .collect();
    format!("{}.{}@omniviz.local", prefix, cleaned)
}

/// Core login logic accepting Student/Employee ID (`reg_no`) or legacy email.
async fn login_with_pool(
    identifier: &str,
    password: &str,
    pool: &sqlx::SqlitePool,
    session_store: &SessionStore,
) -> Result<LoginResponse, String> {
    let normalized = identifier.trim().to_lowercase();
    if normalized.is_empty() {
        return Err("Student or Employee ID is required".to_string());
    }

    let user: UserRow = sqlx::query_as(
        "SELECT id, reg_no, full_name, email, password_hash, role, is_active \
         FROM users WHERE LOWER(COALESCE(reg_no, '')) = ? OR LOWER(email) = ?",
    )
    .bind(&normalized)
    .bind(&normalized)
    .fetch_optional(pool)
    .await
    .map_err(|e| format!("Database error: {}", e))?
    .ok_or_else(|| "Invalid ID or password".to_string())?;

    if user.is_active == 0 {
        return Err("Account is deactivated. Contact your administrator.".to_string());
    }

    if !verify_password(password, &user.password_hash) {
        return Err("Invalid ID or password".to_string());
    }

    let token = session_store.create_session(&user.id);

    Ok(LoginResponse {
        user: user.to_response(),
        session_token: token,
    })
}

async fn create_user_by_id(
    full_name: &str,
    user_id_code: &str,
    password: &str,
    role: &str,
    pool: &sqlx::SqlitePool,
) -> Result<UserResponse, String> {
    let full_name = full_name.trim().to_string();
    let id_trimmed = user_id_code.trim().to_string();
    let id_upper = id_trimmed.to_uppercase();
    let id_lower = id_trimmed.to_lowercase();

    if full_name.is_empty() {
        return Err("Full name is required".to_string());
    }
    if id_trimmed.len() < 3 {
        return Err("ID must be at least 3 characters".to_string());
    }
    if password.len() < 6 {
        return Err("Password must be at least 6 characters".to_string());
    }

    let prefix = if role == "student" { "stu" } else { "emp" };
    let internal_email = sanitize_id_for_email(&id_lower, prefix);

    let existing: Option<(String,)> = sqlx::query_as(
        "SELECT id FROM users WHERE LOWER(COALESCE(reg_no, '')) = ? OR LOWER(email) = ?",
    )
    .bind(&id_lower)
    .bind(&internal_email)
    .fetch_optional(pool)
    .await
    .map_err(|e| format!("Database error: {}", e))?;

    if existing.is_some() {
        return Err("An account with this ID already exists".to_string());
    }

    let password_hash = hash_password(password)?;
    let id = uuid::Uuid::new_v4().to_string();
    let now = chrono::Utc::now().to_rfc3339();

    sqlx::query(
        "INSERT INTO users (id, reg_no, full_name, email, password_hash, role, is_immutable, is_demo, is_active, created_at) \
         VALUES (?, ?, ?, ?, ?, ?, 0, 0, 1, ?)",
    )
    .bind(&id)
    .bind(&id_upper)
    .bind(&full_name)
    .bind(&internal_email)
    .bind(&password_hash)
    .bind(role)
    .bind(&now)
    .execute(pool)
    .await
    .map_err(|e| format!("Failed to create account: {}", e))?;

    Ok(UserResponse {
        id,
        reg_no: Some(id_upper),
        full_name,
        email: internal_email,
        role: role.to_string(),
        is_active: true,
    })
}

async fn register_student_with_pool(
    full_name: &str,
    student_id: &str,
    password: &str,
    pool: &sqlx::SqlitePool,
) -> Result<UserResponse, String> {
    create_user_by_id(full_name, student_id, password, "student", pool).await
}

async fn register_employee_with_pool(
    full_name: &str,
    employee_id: &str,
    password: &str,
    admin_key: &str,
    pool: &sqlx::SqlitePool,
) -> Result<UserResponse, String> {
    let active_key = get_or_rotate_employee_key(pool, false).await?;
    if admin_key.trim().to_uppercase() != active_key.key.to_uppercase() {
        return Err("Invalid or expired 24-hour Admin Key. Ask your Admin for the current key.".to_string());
    }
    create_user_by_id(full_name, employee_id, password, "faculty", pool).await
}

async fn change_password_with_pool(
    user_id: &str,
    current_password: &str,
    new_password: &str,
    pool: &sqlx::SqlitePool,
) -> Result<bool, String> {
    if new_password.len() < 6 {
        return Err("New password must be at least 6 characters".to_string());
    }

    let row: (String,) = sqlx::query_as("SELECT password_hash FROM users WHERE id = ?")
        .bind(user_id)
        .fetch_optional(pool)
        .await
        .map_err(|e| format!("Database error: {}", e))?
        .ok_or_else(|| "User not found".to_string())?;

    if !verify_password(current_password, &row.0) {
        return Err("Current password is incorrect".to_string());
    }

    let new_hash = hash_password(new_password)?;
    sqlx::query("UPDATE users SET password_hash = ? WHERE id = ?")
        .bind(&new_hash)
        .bind(user_id)
        .execute(pool)
        .await
        .map_err(|e| format!("Failed to update password: {}", e))?;

    Ok(true)
}

#[tauri::command]
pub async fn login(
    identifier: String,
    password: String,
    db: State<'_, AppDb>,
    session_store: State<'_, SessionStore>,
) -> Result<LoginResponse, String> {
    login_with_pool(&identifier, &password, get_pool(&db), &session_store).await
}

#[tauri::command]
pub async fn register_student(
    full_name: String,
    student_id: String,
    password: String,
    db: State<'_, AppDb>,
) -> Result<UserResponse, String> {
    register_student_with_pool(&full_name, &student_id, &password, get_pool(&db)).await
}

#[tauri::command]
pub async fn register_employee(
    full_name: String,
    employee_id: String,
    password: String,
    admin_key: String,
    db: State<'_, AppDb>,
) -> Result<UserResponse, String> {
    register_employee_with_pool(&full_name, &employee_id, &password, &admin_key, get_pool(&db)).await
}

#[tauri::command]
pub async fn register_faculty(
    full_name: String,
    employee_id: String,
    password: String,
    faculty_code: String,
    db: State<'_, AppDb>,
) -> Result<UserResponse, String> {
    register_employee_with_pool(&full_name, &employee_id, &password, &faculty_code, get_pool(&db)).await
}

#[tauri::command]
pub async fn change_password(
    session_token: String,
    current_password: String,
    new_password: String,
    db: State<'_, AppDb>,
    session_store: State<'_, SessionStore>,
) -> Result<bool, String> {
    let user_id = session_store
        .validate_session(&session_token)
        .ok_or_else(|| "Invalid or expired session".to_string())?;
    change_password_with_pool(&user_id, &current_password, &new_password, get_pool(&db)).await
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
        "SELECT id, reg_no, full_name, email, password_hash, role, is_active FROM users WHERE id = ?",
    )
    .bind(&user_id)
    .fetch_optional(pool)
    .await
    .map_err(|e| format!("Database error: {}", e))?
    .ok_or_else(|| "User not found".to_string())?;

    Ok(user.to_response())
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::db::init_db;

    #[tokio::test]
    async fn test_demo_logins_and_registrations() {
        let temp_dir = std::env::temp_dir().join(format!(
            "omniviz_auth_test_{}",
            uuid::Uuid::new_v4()
        ));
        let app_db = init_db(temp_dir.clone())
            .await
            .expect("init_db should succeed");
        let sessions = SessionStore::new();

        // All 3 demo accounts should log in via their Student/Employee/Admin ID
        for (identifier, password, expected_role) in [
            ("ADMIN-001", "admin123", "admin"),
            ("EMP-DEMO", "faculty123", "faculty"),
            ("STU-DEMO", "student123", "student"),
            ("admin@omniviz.local", "admin123", "admin"),
        ] {
            let res = login_with_pool(identifier, password, &app_db.pool, &sessions)
                .await
                .unwrap_or_else(|e| panic!("demo login {} failed: {}", identifier, e));
            assert_eq!(res.user.role, expected_role);
            assert!(sessions.validate_session(&res.session_token).is_some());
        }

        // Student registration with Student ID (no email)
        let student = register_student_with_pool(
            "Ada Lovelace",
            "21cs101",
            "secret123",
            &app_db.pool,
        )
        .await
        .expect("student registration should succeed");
        assert_eq!(student.reg_no.as_deref(), Some("21CS101"));
        assert_eq!(student.role, "student");

        let student_login = login_with_pool("21cs101", "secret123", &app_db.pool, &sessions)
            .await
            .expect("registered student should log in by ID");
        assert_eq!(student_login.user.id, student.id);

        // Password change test
        assert!(
            change_password_with_pool(&student.id, "secret123", "newpass999", &app_db.pool)
                .await
                .expect("password change should succeed")
        );
        assert!(login_with_pool("21CS101", "secret123", &app_db.pool, &sessions)
            .await
            .is_err());
        assert!(login_with_pool("21CS101", "newpass999", &app_db.pool, &sessions)
            .await
            .is_ok());

        // Duplicate ID must fail
        let dup_err = register_student_with_pool("Duplicate", "21CS101", "secret123", &app_db.pool)
            .await
            .unwrap_err();
        assert!(dup_err.contains("already exists"), "unexpected error: {}", dup_err);

        // Invalid 24h key must fail
        let bad_key = register_employee_with_pool(
            "Grace Hopper",
            "EMP-900",
            "secret123",
            "WRONG-KEY",
            &app_db.pool,
        )
        .await
        .unwrap_err();
        assert!(bad_key.contains("24-hour Admin Key"), "unexpected error: {}", bad_key);

        // Valid 24h key should succeed
        let active_key = get_or_rotate_employee_key(&app_db.pool, false)
            .await
            .expect("should read active 24h key");
        assert!(active_key.seconds_remaining > 0);
        let employee = register_employee_with_pool(
            "Grace Hopper",
            "EMP-900",
            "secret123",
            &active_key.key,
            &app_db.pool,
        )
        .await
        .expect("employee registration with 24h key should succeed");
        assert_eq!(employee.role, "faculty");
        assert_eq!(employee.reg_no.as_deref(), Some("EMP-900"));

        drop(app_db);
        let _ = std::fs::remove_dir_all(&temp_dir);
    }
}
