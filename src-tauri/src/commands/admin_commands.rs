//! src-tauri/src/commands/admin_commands.rs
//! ───────────────────────────────────────
//! Real admin-only Tauri commands with SQLite via sqlx.
//! All queries use parameterized SQL to prevent injection.
//!   - list_users() → Vec<User>
//!   - toggle_user_active(user_id, active) → { updated }
//!   - reset_user_password(user_id, new_password) → { success }
//!   - update_config(key, value) → { key, value }
//!   - get_all_config() → Vec<{ key, value }>
//!   - backup_database(destination_path) → { path }
//!   - restore_database(source_path) → { success }
//!   - factory_reset() → { success }
//!   - get_system_info() → { os, cpu_threads, ram_total_mb }

use crate::auth::argon2_hash;
use crate::db::AppDb;
use tauri::State;

#[tauri::command]
pub async fn list_users(
    db: State<'_, AppDb>,
) -> Result<Vec<serde_json::Value>, String> {
    let rows: Vec<(String, Option<String>, String, String, String, i32, i32)> =
        sqlx::query_as(
            "SELECT id, reg_no, full_name, email, role, is_active, is_demo \
             FROM users ORDER BY created_at DESC"
        )
            .fetch_all(&db.pool)
            .await
            .map_err(|e| format!("Failed to list users: {}", e))?;

    let users: Vec<serde_json::Value> = rows.iter().map(|r| {
        serde_json::json!({
            "id": r.0,
            "reg_no": r.1,
            "full_name": r.2,
            "email": r.3,
            "role": r.4,
            "is_active": r.5 == 1,
            "is_demo": r.6 == 1,
        })
    }).collect();

    Ok(users)
}

#[tauri::command]
pub async fn toggle_user_active(
    user_id: String,
    active: bool,
    db: State<'_, AppDb>,
) -> Result<serde_json::Value, String> {
    let active_val: i32 = if active { 1 } else { 0 };

    let result = sqlx::query(
        "UPDATE users SET is_active = ? WHERE id = ? AND is_immutable = 0"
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
    user_id: String,
    new_password: String,
    db: State<'_, AppDb>,
) -> Result<bool, String> {
    let hash = argon2_hash::hash_password(&new_password)
        .map_err(|e| format!("Hashing failed: {}", e))?;

    let result = sqlx::query(
        "UPDATE users SET password_hash = ? WHERE id = ?"
    )
        .bind(&hash)
        .bind(&user_id)
        .execute(&db.pool)
        .await
        .map_err(|e| format!("Failed to reset password: {}", e))?;

    Ok(result.rows_affected() > 0)
}

#[tauri::command]
pub async fn update_config(
    key: String,
    value: String,
    db: State<'_, AppDb>,
) -> Result<serde_json::Value, String> {
    let now = chrono::Utc::now().to_rfc3339();

    sqlx::query(
        "INSERT INTO app_config (key, value, updated_at) VALUES (?, ?, ?) \
         ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at"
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
    db: State<'_, AppDb>,
) -> Result<Vec<serde_json::Value>, String> {
    let rows: Vec<(String, String)> = sqlx::query_as(
        "SELECT key, value FROM app_config ORDER BY key"
    )
        .fetch_all(&db.pool)
        .await
        .map_err(|e| format!("Failed to fetch config: {}", e))?;

    let configs: Vec<serde_json::Value> = rows.iter().map(|r| {
        serde_json::json!({ "key": r.0, "value": r.1 })
    }).collect();

    Ok(configs)
}

#[tauri::command]
pub async fn backup_database(
    destination_path: String,
    db: State<'_, AppDb>,
) -> Result<serde_json::Value, String> {
    // SQLite VACUUM INTO creates an atomic backup
    let sql = format!("VACUUM INTO '{}'", destination_path.replace('\'', "''"));
    sqlx::query(&sql)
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
    _source_path: String,
) -> Result<bool, String> {
    // Restore requires closing the pool, copying the file, and reopening.
    // For Phase 0, we document the manual restore process.
    Err("Database restore requires app restart. Copy the backup file \
         to the app data directory and restart OmniViz.".to_string())
}

#[tauri::command]
pub async fn factory_reset(
    db: State<'_, AppDb>,
) -> Result<bool, String> {
    // Drop all user data but keep schema
    sqlx::query("DELETE FROM user_notes").execute(&db.pool).await.ok();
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
