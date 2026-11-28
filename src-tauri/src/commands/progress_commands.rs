//! src-tauri/src/commands/progress_commands.rs
//! ───────────────────────────────────────────
//! CRUD commands for the module_progress table:
//!   - get_all_progress(user_id) → Vec<ModuleProgress>
//!   - update_progress(user_id, module_id, fields) → ModuleProgress
//!   - mark_explored(user_id, module_id) → ()
//!   - mark_mastered(user_id, module_id) → ()
//!   - record_drill_attempt(user_id, module_id) → { attempts, passed }
//!
//! All writes update the `updated_at` timestamp automatically.

use serde::{Deserialize, Serialize};

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct ModuleProgress {
    pub id: String,
    pub user_id: String,
    pub subject: String,
    pub module_id: String,
    pub tier: String,
    pub status: String,
    pub sim_checkpoints_done: i32,
    pub drill_attempts: i32,
    pub drill_passed: i32,
    pub quiz_passed: i32,
    pub tested_out: i32,
}

#[tauri::command]
pub async fn get_all_progress(user_id: String) -> Result<Vec<ModuleProgress>, String> {
    Err("Not implemented yet".to_string())
}

#[tauri::command]
pub async fn update_progress(user_id: String, module_id: String) -> Result<ModuleProgress, String> {
    Err("Not implemented yet".to_string())
}

#[tauri::command]
pub async fn mark_explored(user_id: String, module_id: String) -> Result<(), String> {
    Err("Not implemented yet".to_string())
}

#[tauri::command]
pub async fn mark_mastered(user_id: String, module_id: String) -> Result<(), String> {
    Err("Not implemented yet".to_string())
}

#[tauri::command]
pub async fn record_drill_attempt(user_id: String, module_id: String) -> Result<serde_json::Value, String> {
    Err("Not implemented yet".to_string())
}
