//! src-tauri/src/lib.rs
//! ────────────────────
//! OmniViz Tauri application builder.
//! Registers all plugins (SQL/SQLite, Shell, Filesystem, Dialog) and
//! mounts all custom IPC command handlers from the `commands` module.
//! On startup: initializes SQLite via `db::init_db()`, runs migrations,
//! seeds demo accounts, and injects `AppDb` + `SessionStore` into Tauri state.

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
use tauri::Manager;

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
        .manage(ai::new_state())
        .manage(ai_commands::DownloadControl::new())
        // ── IPC Command Handlers ──
        .invoke_handler(tauri::generate_handler![
            // Auth
            auth_commands::login,
            auth_commands::register_student,
            auth_commands::register_employee,
            auth_commands::register_faculty,
            auth_commands::change_password,
            auth_commands::logout,
            auth_commands::get_current_user,
            // Progress
            progress_commands::get_all_progress,
            progress_commands::update_progress,
            progress_commands::mark_explored,
            progress_commands::mark_mastered,
            progress_commands::record_drill_attempt,
            progress_commands::record_quiz_score,
            progress_commands::get_user_scores,
            progress_commands::reset_user_progress,
            // Sandbox (Code Execution)
            sandbox_commands::run_code,
            sandbox_commands::run_code_with_viz,
            sandbox_commands::check_runtime_available,
            // AI Engine & Documents
            ai_commands::ai_chat,
            ai_commands::ai_generate_quiz,
            ai_commands::ai_inject_viz,
            ai_commands::ai_tutor_hint,
            ai_commands::ai_prove_it,
            ai_commands::ai_status,
            ai_commands::ai_start,
            ai_commands::ai_stop,
            ai_commands::get_recommended_models,
            ai_commands::list_installed_models,
            ai_commands::install_model_from_catalog,
            ai_commands::cancel_model_download,
            ai_commands::install_llama_runtime,
            ai_commands::delete_installed_model,
            ai_commands::extract_document_text,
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
            // Admin & Updater
            admin_commands::list_users,
            admin_commands::get_app_overview,
            admin_commands::get_employee_reg_key,
            admin_commands::rotate_employee_reg_key,
            admin_commands::toggle_user_active,
            admin_commands::reset_user_password,
            admin_commands::update_config,
            admin_commands::get_all_config,
            admin_commands::backup_database,
            admin_commands::restore_database,
            admin_commands::factory_reset,
            admin_commands::get_system_info,
            admin_commands::check_for_update,
            admin_commands::download_and_launch_update,
        ])
        // ── App Setup ──
        .setup(|app| {
            let app_handle = app.handle().clone();
            let app_data = app_handle
                .path()
                .app_data_dir()
                .map_err(|e| format!("Failed to get app data dir: {}", e))?;

            // Initialize SQLite synchronously before any frontend IPC calls can run
            let app_db = tauri::async_runtime::block_on(db::init_db(app_data))
                .map_err(|e| {
                    eprintln!("[OmniViz] FATAL: Database initialization failed: {}", e);
                    e
                })?;

            app_handle.manage(app_db);
            println!("[OmniViz] AppDb registered as managed state");

            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running OmniViz");
}
