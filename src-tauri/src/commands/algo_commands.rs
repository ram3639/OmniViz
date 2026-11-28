//! src-tauri/src/commands/algo_commands.rs
//! ───────────────────────────────────────
//! CRUD commands for the custom_algorithms table:
//!   - save_algorithm(user_id, title, subject, language, code, input, engine) → Algorithm
//!   - get_algorithms(user_id) → Vec<Algorithm>
//!   - get_algorithm(id) → Algorithm
//!   - update_algorithm(id, fields) → Algorithm
//!   - delete_algorithm(id) → { deleted }

use serde::{Deserialize, Serialize};

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct Algorithm {
    pub id: String,
    pub user_id: String,
    pub title: String,
    pub subject: String,
    pub language: String,
    pub source_code: String,
    pub custom_input_json: Option<String>,
    pub viz_engine: String,
    pub is_faculty_demo: bool,
}

#[tauri::command]
pub async fn save_algorithm(user_id: String, title: String, subject: String, language: String, source_code: String, custom_input_json: Option<String>, viz_engine: String) -> Result<Algorithm, String> {
    Err("Not implemented yet".to_string())
}

#[tauri::command]
pub async fn get_algorithms(user_id: String) -> Result<Vec<Algorithm>, String> {
    Err("Not implemented yet".to_string())
}

#[tauri::command]
pub async fn get_algorithm(id: String) -> Result<Algorithm, String> {
    Err("Not implemented yet".to_string())
}

#[tauri::command]
pub async fn update_algorithm(id: String, title: Option<String>, source_code: Option<String>, custom_input_json: Option<String>) -> Result<Algorithm, String> {
    Err("Not implemented yet".to_string())
}

#[tauri::command]
pub async fn delete_algorithm(id: String) -> Result<bool, String> {
    Err("Not implemented yet".to_string())
}
