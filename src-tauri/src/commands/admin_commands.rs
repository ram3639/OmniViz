//! src-tauri/src/commands/admin_commands.rs
//! ───────────────────────────────────────
//! Admin-only Tauri commands (role-guarded):
//!   - list_users() → Vec<User>
//!   - toggle_user_active(user_id, active) → User
//!   - reset_user_password(user_id, new_password) → { success }
//!   - update_config(key, value) → Config
//!   - get_all_config() → Vec<Config>
//!   - backup_database(destination_path) → { path, size_bytes }
//!   - restore_database(source_path) → { success }
//!   - factory_reset() → { success }
//!   - get_system_info() → { ram_total, ram_used, cpu_name, cores, ... }

#[tauri::command]
pub async fn list_users() -> Result<Vec<serde_json::Value>, String> {
    Err("Not implemented yet".to_string())
}

#[tauri::command]
pub async fn toggle_user_active(user_id: String, active: bool) -> Result<serde_json::Value, String> {
    Err("Not implemented yet".to_string())
}

#[tauri::command]
pub async fn reset_user_password(user_id: String, new_password: String) -> Result<bool, String> {
    Err("Not implemented yet".to_string())
}

#[tauri::command]
pub async fn update_config(key: String, value: String) -> Result<serde_json::Value, String> {
    Err("Not implemented yet".to_string())
}

#[tauri::command]
pub async fn get_all_config() -> Result<Vec<serde_json::Value>, String> {
    Err("Not implemented yet".to_string())
}

#[tauri::command]
pub async fn backup_database(destination_path: String) -> Result<serde_json::Value, String> {
    Err("Not implemented yet".to_string())
}

#[tauri::command]
pub async fn restore_database(source_path: String) -> Result<bool, String> {
    Err("Not implemented yet".to_string())
}

#[tauri::command]
pub async fn factory_reset() -> Result<bool, String> {
    Err("Not implemented yet".to_string())
}

#[tauri::command]
pub async fn get_system_info() -> Result<serde_json::Value, String> {
    Err("Not implemented yet".to_string())
}
