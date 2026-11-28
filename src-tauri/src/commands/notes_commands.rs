//! src-tauri/src/commands/notes_commands.rs
//! ───────────────────────────────────────
//! CRUD commands for the user_notes table:
//!   - save_note(user_id, module_id, note_markdown, bookmark_frame?) → Note
//!   - get_notes(user_id, module_id?) → Vec<Note>
//!   - update_note(id, note_markdown, bookmark_frame?) → Note
//!   - delete_note(id) → { deleted }
//!   - search_notes(user_id, query) → Vec<Note>

use serde::{Deserialize, Serialize};

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct Note {
    pub id: String,
    pub user_id: String,
    pub module_id: String,
    pub bookmark_frame: Option<i32>,
    pub note_markdown: String,
}

#[tauri::command]
pub async fn save_note(user_id: String, module_id: String, note_markdown: String, bookmark_frame: Option<i32>) -> Result<Note, String> {
    Err("Not implemented yet".to_string())
}

#[tauri::command]
pub async fn get_notes(user_id: String, module_id: Option<String>) -> Result<Vec<Note>, String> {
    Err("Not implemented yet".to_string())
}

#[tauri::command]
pub async fn update_note(id: String, note_markdown: String, bookmark_frame: Option<i32>) -> Result<Note, String> {
    Err("Not implemented yet".to_string())
}

#[tauri::command]
pub async fn delete_note(id: String) -> Result<bool, String> {
    Err("Not implemented yet".to_string())
}

#[tauri::command]
pub async fn search_notes(user_id: String, query: String) -> Result<Vec<Note>, String> {
    Err("Not implemented yet".to_string())
}
