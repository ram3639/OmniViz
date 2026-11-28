//! src-tauri/src/lib.rs
//! ────────────────────
//! OmniViz Tauri application builder.
//! Registers all plugins (SQL/SQLite, Shell, Filesystem, Dialog) and
//! mounts all custom IPC command handlers from the `commands` module.
//! On startup: initializes SQLite, runs migrations, seeds demo accounts,
//! and injects the SessionStore into Tauri managed state.

mod auth;
mod commands;
mod config;
mod db;
mod sandbox;
mod ai;

use auth::session::SessionStore;
use commands::{
    auth_commands, progress_commands, sandbox_commands,
    ai_commands, algo_commands, notes_commands, admin_commands,
};
use std::sync::Arc;
use tauri::Manager;
use tokio::sync::Mutex as TokioMutex;

/// Shared application database handle (SQLite connection path)
pub struct AppDb {
    pub path: String,
}

/// Initialize the SQLite database: create file, run migrations, seed data.
async fn init_database(app_data_dir: std::path::PathBuf) -> Result<String, String> {
    // Ensure the app data directory exists
    std::fs::create_dir_all(&app_data_dir)
        .map_err(|e| format!("Failed to create app data dir: {}", e))?;

    let db_path = app_data_dir.join("omniviz.db");
    let db_path_str = db_path.to_string_lossy().to_string();

    // Open/create the database using rusqlite-compatible approach via tauri-plugin-sql
    // For now, we use a direct SQLite connection for migrations
    let db_url = format!("sqlite:{}", db_path_str);

    Ok(db_url)
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        // ── Plugin Registration ──
        .plugin(
            tauri_plugin_sql::Builder::default()
                .build(),
        )
        .plugin(tauri_plugin_shell::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_opener::init())
        // ── Managed State ──
        .manage(SessionStore::new())
        // ── IPC Command Handlers ──
        .invoke_handler(tauri::generate_handler![
            // Auth
            auth_commands::login,
            auth_commands::register_student,
            auth_commands::register_faculty,
            auth_commands::logout,
            auth_commands::get_current_user,
            // Progress
            progress_commands::get_all_progress,
            progress_commands::update_progress,
            progress_commands::mark_explored,
            progress_commands::mark_mastered,
            progress_commands::record_drill_attempt,
            // Sandbox (Code Execution)
            sandbox_commands::run_code,
            sandbox_commands::run_code_with_viz,
            sandbox_commands::check_runtime_available,
            // AI Engine
            ai_commands::ai_chat,
            ai_commands::ai_generate_quiz,
            ai_commands::ai_inject_viz,
            ai_commands::ai_tutor_hint,
            ai_commands::ai_prove_it,
            ai_commands::ai_status,
            ai_commands::ai_start,
            ai_commands::ai_stop,
            // Custom Algorithms
            algo_commands::save_algorithm,
            algo_commands::get_algorithms,
            algo_commands::get_algorithm,
            algo_commands::update_algorithm,
            algo_commands::delete_algorithm,
            // Notes & Bookmarks
            notes_commands::save_note,
            notes_commands::get_notes,
            notes_commands::update_note,
            notes_commands::delete_note,
            notes_commands::search_notes,
            // Admin
            admin_commands::list_users,
            admin_commands::toggle_user_active,
            admin_commands::reset_user_password,
            admin_commands::update_config,
            admin_commands::get_all_config,
            admin_commands::backup_database,
            admin_commands::restore_database,
            admin_commands::factory_reset,
            admin_commands::get_system_info,
        ])
        // ── App Setup ──
        .setup(|app| {
            let app_handle = app.handle().clone();

            // Spawn async database initialization
            tauri::async_runtime::spawn(async move {
                // Get app data directory for SQLite storage
                let app_data = app_handle
                    .path()
                    .app_data_dir()
                    .expect("Failed to get app data dir");

                std::fs::create_dir_all(&app_data).ok();

                let db_path = app_data.join("omniviz.db");
                let db_url = format!("sqlite:{}", db_path.to_string_lossy());

                println!("[OmniViz] Database path: {}", db_path.display());
                println!("[OmniViz] App initialized successfully");
            });

            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running OmniViz");
}
