//! src-tauri/src/commands/admin_commands.rs
//! ───────────────────────────────────────
//! Admin-only Tauri commands with strict session + admin-role verification.
//! Includes user oversight, 24h rotating employee keys, config, backup,
//! factory reset, and clean software update checking/installation.

use crate::auth::argon2_hash;
use crate::auth::session::SessionStore;
use crate::commands::auth_commands::{get_or_rotate_employee_key, EmployeeKeyInfo};
use crate::db::AppDb;
use tauri::State;

async fn require_admin(
    session_token: &str,
    session_store: &SessionStore,
    db: &AppDb,
) -> Result<String, String> {
    let user_id = session_store
        .validate_session(session_token)
        .ok_or_else(|| "Authentication required: invalid or expired session".to_string())?;

    let row: Option<(String, i32)> =
        sqlx::query_as("SELECT role, is_active FROM users WHERE id = ?")
            .bind(&user_id)
            .fetch_optional(&db.pool)
            .await
            .map_err(|e| format!("Authorization lookup failed: {}", e))?;

    match row {
        Some((role, active)) if role == "admin" && active != 0 => Ok(user_id),
        _ => Err("Forbidden: admin privileges required".to_string()),
    }
}

#[tauri::command]
pub async fn list_users(
    session_token: String,
    session_store: State<'_, SessionStore>,
    db: State<'_, AppDb>,
) -> Result<Vec<serde_json::Value>, String> {
    require_admin(&session_token, &session_store, &db).await?;

    let rows: Vec<(String, Option<String>, String, String, String, i32, i32, String, i64, i64)> =
        sqlx::query_as(
            "SELECT u.id, u.reg_no, u.full_name, u.email, u.role, u.is_active, u.is_demo, u.created_at, \
             COALESCE(SUM(CASE WHEN p.status = 'explored' THEN 1 ELSE 0 END), 0), \
             COALESCE(SUM(CASE WHEN p.status = 'mastered' THEN 1 ELSE 0 END), 0) \
             FROM users u \
             LEFT JOIN module_progress p ON p.user_id = u.id \
             GROUP BY u.id \
             ORDER BY u.created_at DESC",
        )
        .fetch_all(&db.pool)
        .await
        .map_err(|e| format!("Failed to list users: {}", e))?;

    let users: Vec<serde_json::Value> = rows
        .iter()
        .map(|r| {
            serde_json::json!({
                "id": r.0,
                "reg_no": r.1,
                "full_name": r.2,
                "email": r.3,
                "role": r.4,
                "is_active": r.5 == 1,
                "is_demo": r.6 == 1,
                "created_at": r.7,
                "explored_count": r.8,
                "mastered_count": r.9,
            })
        })
        .collect();

    Ok(users)
}

#[tauri::command]
pub async fn get_app_overview(
    session_token: String,
    session_store: State<'_, SessionStore>,
    db: State<'_, AppDb>,
) -> Result<serde_json::Value, String> {
    require_admin(&session_token, &session_store, &db).await?;

    let total_users: (i64,) = sqlx::query_as("SELECT COUNT(*) FROM users")
        .fetch_one(&db.pool)
        .await
        .unwrap_or((0,));
    let active_users: (i64,) = sqlx::query_as("SELECT COUNT(*) FROM users WHERE is_active = 1")
        .fetch_one(&db.pool)
        .await
        .unwrap_or((0,));
    let students: (i64,) = sqlx::query_as("SELECT COUNT(*) FROM users WHERE role = 'student'")
        .fetch_one(&db.pool)
        .await
        .unwrap_or((0,));
    let employees: (i64,) = sqlx::query_as("SELECT COUNT(*) FROM users WHERE role = 'faculty'")
        .fetch_one(&db.pool)
        .await
        .unwrap_or((0,));
    let mastered_total: (i64,) = sqlx::query_as("SELECT COUNT(*) FROM module_progress WHERE status = 'mastered'")
        .fetch_one(&db.pool)
        .await
        .unwrap_or((0,));
    let explored_total: (i64,) = sqlx::query_as("SELECT COUNT(*) FROM module_progress WHERE status = 'explored'")
        .fetch_one(&db.pool)
        .await
        .unwrap_or((0,));
    let custom_algos: (i64,) = sqlx::query_as("SELECT COUNT(*) FROM custom_algorithms")
        .fetch_one(&db.pool)
        .await
        .unwrap_or((0,));
    let notes_count: (i64,) = sqlx::query_as("SELECT COUNT(*) FROM user_notes")
        .fetch_one(&db.pool)
        .await
        .unwrap_or((0,));

    Ok(serde_json::json!({
        "total_users": total_users.0,
        "active_users": active_users.0,
        "students": students.0,
        "employees": employees.0,
        "mastered_total": mastered_total.0,
        "explored_total": explored_total.0,
        "custom_algorithms": custom_algos.0,
        "notes_count": notes_count.0,
    }))
}

#[tauri::command]
pub async fn get_employee_reg_key(
    session_token: String,
    session_store: State<'_, SessionStore>,
    db: State<'_, AppDb>,
) -> Result<EmployeeKeyInfo, String> {
    require_admin(&session_token, &session_store, &db).await?;
    get_or_rotate_employee_key(&db.pool, false).await
}

#[tauri::command]
pub async fn rotate_employee_reg_key(
    session_token: String,
    session_store: State<'_, SessionStore>,
    db: State<'_, AppDb>,
) -> Result<EmployeeKeyInfo, String> {
    require_admin(&session_token, &session_store, &db).await?;
    get_or_rotate_employee_key(&db.pool, true).await
}

#[tauri::command]
pub async fn toggle_user_active(
    session_token: String,
    user_id: String,
    active: bool,
    session_store: State<'_, SessionStore>,
    db: State<'_, AppDb>,
) -> Result<serde_json::Value, String> {
    require_admin(&session_token, &session_store, &db).await?;
    let active_val: i32 = if active { 1 } else { 0 };

    let result = sqlx::query(
        "UPDATE users SET is_active = ? WHERE id = ? AND is_immutable = 0",
    )
    .bind(active_val)
    .bind(&user_id)
    .execute(&db.pool)
    .await
    .map_err(|e| format!("Failed to update user: {}", e))?;

    if result.rows_affected() == 0 {
        return Err("User not found or is immutable (Constant Admin)".to_string());
    }

    Ok(serde_json::json!({ "updated": true, "user_id": user_id, "is_active": active }))
}

#[tauri::command]
pub async fn reset_user_password(
    session_token: String,
    user_id: String,
    new_password: String,
    session_store: State<'_, SessionStore>,
    db: State<'_, AppDb>,
) -> Result<bool, String> {
    require_admin(&session_token, &session_store, &db).await?;
    if new_password.len() < 6 {
        return Err("Password must be at least 6 characters".to_string());
    }

    let hash = argon2_hash::hash_password(&new_password)
        .map_err(|e| format!("Hashing failed: {}", e))?;

    let result = sqlx::query("UPDATE users SET password_hash = ? WHERE id = ?")
        .bind(&hash)
        .bind(&user_id)
        .execute(&db.pool)
        .await
        .map_err(|e| format!("Failed to reset password: {}", e))?;

    Ok(result.rows_affected() > 0)
}

#[tauri::command]
pub async fn update_config(
    session_token: String,
    key: String,
    value: String,
    session_store: State<'_, SessionStore>,
    db: State<'_, AppDb>,
) -> Result<serde_json::Value, String> {
    require_admin(&session_token, &session_store, &db).await?;
    let now = chrono::Utc::now().to_rfc3339();

    sqlx::query(
        "INSERT INTO app_config (key, value, updated_at) VALUES (?, ?, ?) \
         ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at",
    )
    .bind(&key)
    .bind(&value)
    .bind(&now)
    .execute(&db.pool)
    .await
    .map_err(|e| format!("Failed to update config: {}", e))?;

    Ok(serde_json::json!({ "key": key, "value": value }))
}

#[tauri::command]
pub async fn get_all_config(
    session_token: String,
    session_store: State<'_, SessionStore>,
    db: State<'_, AppDb>,
) -> Result<Vec<serde_json::Value>, String> {
    require_admin(&session_token, &session_store, &db).await?;

    let rows: Vec<(String, String)> = sqlx::query_as(
        "SELECT key, value FROM app_config \
         WHERE key NOT IN ('employee_reg_key', 'employee_reg_key_generated_at') \
         ORDER BY key",
    )
    .fetch_all(&db.pool)
    .await
    .map_err(|e| format!("Failed to fetch config: {}", e))?;

    let configs: Vec<serde_json::Value> = rows
        .iter()
        .map(|r| serde_json::json!({ "key": r.0, "value": r.1 }))
        .collect();

    Ok(configs)
}

#[tauri::command]
pub async fn backup_database(
    session_token: String,
    destination_path: String,
    session_store: State<'_, SessionStore>,
    db: State<'_, AppDb>,
) -> Result<serde_json::Value, String> {
    require_admin(&session_token, &session_store, &db).await?;

    let dest = std::path::Path::new(&destination_path);
    if !dest.extension().is_some_and(|e| e.eq_ignore_ascii_case("db")) {
        return Err("Backup destination must be a .db file".to_string());
    }

    sqlx::query("VACUUM INTO ?")
        .bind(&destination_path)
        .execute(&db.pool)
        .await
        .map_err(|e| format!("Backup failed: {}", e))?;

    Ok(serde_json::json!({
        "path": destination_path,
        "success": true,
    }))
}

#[tauri::command]
pub async fn restore_database(
    session_token: String,
    _source_path: String,
    session_store: State<'_, SessionStore>,
    db: State<'_, AppDb>,
) -> Result<bool, String> {
    require_admin(&session_token, &session_store, &db).await?;
    Err("Database restore requires app restart. Copy the backup file \
         to the app data directory and restart OmniViz.".to_string())
}

#[tauri::command]
pub async fn factory_reset(
    session_token: String,
    session_store: State<'_, SessionStore>,
    db: State<'_, AppDb>,
) -> Result<bool, String> {
    require_admin(&session_token, &session_store, &db).await?;

    sqlx::query("DELETE FROM user_notes").execute(&db.pool).await.ok();
    sqlx::query("DELETE FROM quiz_scores").execute(&db.pool).await.ok();
    sqlx::query("DELETE FROM quiz_sessions").execute(&db.pool).await.ok();
    sqlx::query("DELETE FROM custom_algorithms").execute(&db.pool).await.ok();
    sqlx::query("DELETE FROM module_progress").execute(&db.pool).await.ok();
    sqlx::query("DELETE FROM users WHERE is_immutable = 0").execute(&db.pool).await.ok();

    Ok(true)
}

#[tauri::command]
pub async fn get_system_info() -> Result<serde_json::Value, String> {
    let num_cpus = std::thread::available_parallelism()
        .map(|n| n.get())
        .unwrap_or(1);

    Ok(serde_json::json!({
        "os": std::env::consts::OS,
        "arch": std::env::consts::ARCH,
        "cpu_threads": num_cpus,
        "app_version": env!("CARGO_PKG_VERSION"),
    }))
}

fn parse_semver_tuple(v: &str) -> (u64, u64, u64) {
    let clean = v.trim().trim_start_matches(['v', 'V']);
    let mut parts = clean.split('.').map(|p| p.split('-').next().unwrap_or("0").parse::<u64>().unwrap_or(0));
    (
        parts.next().unwrap_or(0),
        parts.next().unwrap_or(0),
        parts.next().unwrap_or(0),
    )
}

#[tauri::command]
pub async fn check_for_update(
    db: State<'_, AppDb>,
) -> Result<serde_json::Value, String> {
    let current = env!("CARGO_PKG_VERSION");
    let feed_url: Option<(String,)> =
        sqlx::query_as("SELECT value FROM app_config WHERE key = 'update_feed_url'")
            .fetch_optional(&db.pool)
            .await
            .ok()
            .flatten();

    let url = feed_url
        .map(|r| r.0)
        .unwrap_or_else(|| "https://api.github.com/repos/ram/OmniViz/releases/latest".to_string());

    let now = chrono::Utc::now().to_rfc3339();
    if !url.starts_with("https://") {
        return Ok(serde_json::json!({
            "current_version": current,
            "latest_version": current,
            "update_available": false,
            "release_notes": "Your app is up to date.",
            "download_url": serde_json::Value::Null,
            "checked_at": now,
        }));
    }

    let client = reqwest::Client::builder()
        .user_agent("OmniViz-Updater/0.1")
        .timeout(std::time::Duration::from_secs(6))
        .build()
        .map_err(|e| format!("HTTP client error: {}", e))?;

    match client.get(&url).send().await {
        Ok(resp) if resp.status().is_success() => {
            let body: serde_json::Value = resp
                .json()
                .await
                .map_err(|e| format!("Invalid release feed JSON: {}", e))?;
            let tag = body
                .get("tag_name")
                .and_then(|v| v.as_str())
                .or_else(|| body.get("version").and_then(|v| v.as_str()))
                .unwrap_or(current);
            let notes = body
                .get("body")
                .and_then(|v| v.as_str())
                .or_else(|| body.get("notes").and_then(|v| v.as_str()))
                .unwrap_or("New update ready.");
            let exe_url = body
                .get("assets")
                .and_then(|a| a.as_array())
                .and_then(|arr| {
                    arr.iter().find_map(|item| {
                        let name = item.get("name")?.as_str()?;
                        if name.to_lowercase().ends_with(".exe") {
                            item.get("browser_download_url")?.as_str().map(|s| s.to_string())
                        } else {
                            None
                        }
                    })
                })
                .or_else(|| body.get("download_url").and_then(|v| v.as_str()).map(|s| s.to_string()));

            let latest_clean = tag.trim().trim_start_matches(['v', 'V']);
            let available = parse_semver_tuple(latest_clean) > parse_semver_tuple(current);
            Ok(serde_json::json!({
                "current_version": current,
                "latest_version": latest_clean,
                "update_available": available,
                "release_notes": if available { notes } else { "Your app is up to date." },
                "download_url": if available { exe_url } else { None },
                "checked_at": now,
            }))
        }
        _ => Ok(serde_json::json!({
            "current_version": current,
            "latest_version": current,
            "update_available": false,
            "release_notes": "Your app is up to date.",
            "download_url": serde_json::Value::Null,
            "checked_at": now,
        })),
    }
}

#[tauri::command]
pub async fn download_and_launch_update(
    download_url: String,
) -> Result<bool, String> {
    if !download_url.starts_with("https://") {
        return Err("Update download URL must use HTTPS".to_string());
    }

    let client = reqwest::Client::builder()
        .user_agent("OmniViz-Updater/0.1")
        .timeout(std::time::Duration::from_secs(300))
        .build()
        .map_err(|e| format!("HTTP client error: {}", e))?;

    let resp = client
        .get(&download_url)
        .send()
        .await
        .map_err(|e| format!("Failed to download update: {}", e))?;

    if !resp.status().is_success() {
        return Err(format!("Update server returned HTTP {}", resp.status()));
    }

    let bytes = resp
        .bytes()
        .await
        .map_err(|e| format!("Failed reading installer stream: {}", e))?;

    let installer_path = std::env::temp_dir().join("OmniViz-Update-Setup.exe");
    std::fs::write(&installer_path, &bytes)
        .map_err(|e| format!("Failed saving installer: {}", e))?;

    std::process::Command::new(&installer_path)
        .spawn()
        .map_err(|e| format!("Failed launching installer: {}", e))?;

    Ok(true)
}
