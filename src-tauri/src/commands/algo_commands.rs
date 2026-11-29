//! src-tauri/src/commands/algo_commands.rs
//! ───────────────────────────────────────
//! CRUD commands for the custom_algorithms table:
//!   - save_algorithm(user_id, title, subject, language, code, input, engine) → Algorithm
//!   - get_algorithms(user_id) → Vec<Algorithm>
//!   - get_algorithm(id) → Algorithm
//!   - update_algorithm(id, fields) → Algorithm
//!   - delete_algorithm(id) → { deleted }
//!
//! Faculty algorithms are flagged with is_faculty_demo=1.
//! All queries use parameterized SQL via sqlx to prevent injection.

use crate::db::AppDb;
use serde::{Deserialize, Serialize};
use tauri::State;

/// Custom algorithm stored in SQLite.
#[derive(Debug, Serialize, Deserialize, Clone, sqlx::FromRow)]
pub struct Algorithm {
    pub id: String,
    pub user_id: String,
    pub title: String,
    pub subject: String,
    pub language: String,
    pub source_code: String,
    pub custom_input_json: Option<String>,
    pub viz_engine: String,
    #[sqlx(try_from = "i32")]
    pub is_faculty_demo: bool,
}

#[tauri::command]
pub async fn save_algorithm(
    user_id: String,
    title: String,
    subject: String,
    language: String,
    source_code: String,
    custom_input_json: Option<String>,
    viz_engine: String,
    db: State<'_, AppDb>,
) -> Result<Algorithm, String> {
    let id = uuid::Uuid::new_v4().to_string();
    let now = chrono::Utc::now().to_rfc3339();

    sqlx::query(
        "INSERT INTO custom_algorithms \
         (id, user_id, title, subject, language, source_code, custom_input_json, viz_engine, is_faculty_demo, updated_at) \
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?)"
    )
        .bind(&id)
        .bind(&user_id)
        .bind(&title)
        .bind(&subject)
        .bind(&language)
        .bind(&source_code)
        .bind(&custom_input_json)
        .bind(&viz_engine)
        .bind(&now)
        .execute(&db.pool)
        .await
        .map_err(|e| format!("Failed to save algorithm: {}", e))?;

    Ok(Algorithm {
        id,
        user_id,
        title,
        subject,
        language,
        source_code,
        custom_input_json,
        viz_engine,
        is_faculty_demo: false,
    })
}

#[tauri::command]
pub async fn get_algorithms(
    user_id: String,
    db: State<'_, AppDb>,
) -> Result<Vec<Algorithm>, String> {
    let rows: Vec<Algorithm> = sqlx::query_as(
        "SELECT id, user_id, title, subject, language, source_code, \
         custom_input_json, viz_engine, is_faculty_demo \
         FROM custom_algorithms WHERE user_id = ? ORDER BY updated_at DESC"
    )
        .bind(&user_id)
        .fetch_all(&db.pool)
        .await
        .map_err(|e| format!("Failed to fetch algorithms: {}", e))?;

    Ok(rows)
}

#[tauri::command]
pub async fn get_algorithm(
    id: String,
    db: State<'_, AppDb>,
) -> Result<Algorithm, String> {
    let algo: Algorithm = sqlx::query_as(
        "SELECT id, user_id, title, subject, language, source_code, \
         custom_input_json, viz_engine, is_faculty_demo \
         FROM custom_algorithms WHERE id = ?"
    )
        .bind(&id)
        .fetch_optional(&db.pool)
        .await
        .map_err(|e| format!("Database error: {}", e))?
        .ok_or_else(|| "Algorithm not found".to_string())?;

    Ok(algo)
}

#[tauri::command]
pub async fn update_algorithm(
    id: String,
    title: Option<String>,
    source_code: Option<String>,
    custom_input_json: Option<String>,
    db: State<'_, AppDb>,
) -> Result<Algorithm, String> {
    let now = chrono::Utc::now().to_rfc3339();

    // Fetch existing
    let existing: Algorithm = sqlx::query_as(
        "SELECT id, user_id, title, subject, language, source_code, \
         custom_input_json, viz_engine, is_faculty_demo \
         FROM custom_algorithms WHERE id = ?"
    )
        .bind(&id)
        .fetch_optional(&db.pool)
        .await
        .map_err(|e| format!("Database error: {}", e))?
        .ok_or_else(|| "Algorithm not found".to_string())?;

    let new_title = title.unwrap_or(existing.title);
    let new_code = source_code.unwrap_or(existing.source_code);
    let new_input = custom_input_json.or(existing.custom_input_json);

    sqlx::query(
        "UPDATE custom_algorithms SET title = ?, source_code = ?, \
         custom_input_json = ?, updated_at = ? WHERE id = ?"
    )
        .bind(&new_title)
        .bind(&new_code)
        .bind(&new_input)
        .bind(&now)
        .bind(&id)
        .execute(&db.pool)
        .await
        .map_err(|e| format!("Failed to update algorithm: {}", e))?;

    Ok(Algorithm {
        id,
        user_id: existing.user_id,
        title: new_title,
        subject: existing.subject,
        language: existing.language,
        source_code: new_code,
        custom_input_json: new_input,
        viz_engine: existing.viz_engine,
        is_faculty_demo: existing.is_faculty_demo,
    })
}

#[tauri::command]
pub async fn delete_algorithm(
    id: String,
    db: State<'_, AppDb>,
) -> Result<bool, String> {
    let result = sqlx::query("DELETE FROM custom_algorithms WHERE id = ?")
        .bind(&id)
        .execute(&db.pool)
        .await
        .map_err(|e| format!("Failed to delete algorithm: {}", e))?;

    Ok(result.rows_affected() > 0)
}
