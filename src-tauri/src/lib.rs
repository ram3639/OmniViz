//! src-tauri/src/lib.rs
//! ────────────────────
//! OmniViz Tauri application builder.
//! Registers all plugins (SQL/SQLite, Shell, Filesystem, Dialog) and
//! mounts all custom IPC command handlers from the `commands` module.
//! This is the central wiring point between the Rust backend and the
//! React frontend — every Tauri `invoke()` call routes through here.

mod auth;
mod commands;
mod config;
mod db;
mod sandbox;
mod ai;

use commands::{
    auth_commands, progress_commands, sandbox_commands,
    ai_commands, algo_commands, notes_commands, admin_commands,
};

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        // ── Plugin Registration ──
        .plugin(tauri_plugin_sql::Builder::new().build())
        .plugin(tauri_plugin_shell::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_opener::init())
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
        // ── Launch ──
        .setup(|app| {
            // Database initialization happens here
            // (migrations + seeding run on first launch)
            let _ = app; // Will be used in Task 6 for DB setup
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running OmniViz");
}
