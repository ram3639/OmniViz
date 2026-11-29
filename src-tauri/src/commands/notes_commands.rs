//! src-tauri/src/commands/notes_commands.rs
//! ───────────────────────────────────────
//! Real CRUD commands for the user_notes table with SQLite via sqlx.
//!   - save_note(user_id, module_id, note_markdown, bookmark_frame?) → Note
//!   - get_notes(user_id, module_id?) → Vec<Note>
//!   - update_note(id, note_markdown, bookmark_frame?) → Note
//!   - delete_note(id) → bool
//!   - search_notes(user_id, query) → Vec<Note>

use crate::db::AppDb;
use serde::{Deserialize, Serialize};
use tauri::State;

/// Inline note stored in SQLite.
#[derive(Debug, Serialize, Deserialize, Clone, sqlx::FromRow)]
pub struct Note {
    pub id: String,
    pub user_id: String,
    pub module_id: String,
    pub bookmark_frame: Option<i32>,
    pub note_markdown: String,
}

#[tauri::command]
pub async fn save_note(
    user_id: String,
    module_id: String,
    note_markdown: String,
    bookmark_frame: Option<i32>,
    db: State<'_, AppDb>,
) -> Result<Note, String> {
    let id = uuid::Uuid::new_v4().to_string();
    let now = chrono::Utc::now().to_rfc3339();

    sqlx::query(
        "INSERT INTO user_notes (id, user_id, module_id, bookmark_frame, note_markdown, updated_at) \
         VALUES (?, ?, ?, ?, ?, ?)"
    )
        .bind(&id)
        .bind(&user_id)
        .bind(&module_id)
        .bind(bookmark_frame)
        .bind(&note_markdown)
        .bind(&now)
        .execute(&db.pool)
        .await
        .map_err(|e| format!("Failed to save note: {}", e))?;

    Ok(Note { id, user_id, module_id, bookmark_frame, note_markdown })
}

#[tauri::command]
pub async fn get_notes(
    user_id: String,
    module_id: Option<String>,
    db: State<'_, AppDb>,
) -> Result<Vec<Note>, String> {
    let notes = if let Some(mid) = module_id {
        sqlx::query_as::<_, Note>(
            "SELECT id, user_id, module_id, bookmark_frame, note_markdown \
             FROM user_notes WHERE user_id = ? AND module_id = ? ORDER BY updated_at DESC"
        )
            .bind(&user_id)
            .bind(&mid)
            .fetch_all(&db.pool)
            .await
    } else {
        sqlx::query_as::<_, Note>(
            "SELECT id, user_id, module_id, bookmark_frame, note_markdown \
             FROM user_notes WHERE user_id = ? ORDER BY updated_at DESC"
        )
            .bind(&user_id)
            .fetch_all(&db.pool)
            .await
    };

    notes.map_err(|e| format!("Failed to fetch notes: {}", e))
}

#[tauri::command]
pub async fn update_note(
    id: String,
    note_markdown: String,
    bookmark_frame: Option<i32>,
    db: State<'_, AppDb>,
) -> Result<Note, String> {
    let now = chrono::Utc::now().to_rfc3339();

    // Fetch existing to get user_id and module_id
    let existing: Note = sqlx::query_as(
        "SELECT id, user_id, module_id, bookmark_frame, note_markdown \
         FROM user_notes WHERE id = ?"
    )
        .bind(&id)
        .fetch_optional(&db.pool)
        .await
        .map_err(|e| format!("Database error: {}", e))?
        .ok_or_else(|| "Note not found".to_string())?;

    sqlx::query(
        "UPDATE user_notes SET note_markdown = ?, bookmark_frame = ?, updated_at = ? WHERE id = ?"
    )
        .bind(&note_markdown)
        .bind(bookmark_frame)
        .bind(&now)
        .bind(&id)
        .execute(&db.pool)
        .await
        .map_err(|e| format!("Failed to update note: {}", e))?;

    Ok(Note {
        id,
        user_id: existing.user_id,
        module_id: existing.module_id,
        bookmark_frame,
        note_markdown,
    })
}

#[tauri::command]
pub async fn delete_note(
    id: String,
    db: State<'_, AppDb>,
) -> Result<bool, String> {
    let result = sqlx::query("DELETE FROM user_notes WHERE id = ?")
        .bind(&id)
        .execute(&db.pool)
        .await
        .map_err(|e| format!("Failed to delete note: {}", e))?;

    Ok(result.rows_affected() > 0)
}

#[tauri::command]
pub async fn search_notes(
    user_id: String,
    query: String,
    db: State<'_, AppDb>,
) -> Result<Vec<Note>, String> {
    let search_pattern = format!("%{}%", query);

    sqlx::query_as::<_, Note>(
        "SELECT id, user_id, module_id, bookmark_frame, note_markdown \
         FROM user_notes WHERE user_id = ? AND note_markdown LIKE ? \
         ORDER BY updated_at DESC"
    )
        .bind(&user_id)
        .bind(&search_pattern)
        .fetch_all(&db.pool)
        .await
        .map_err(|e| format!("Failed to search notes: {}", e))
}
