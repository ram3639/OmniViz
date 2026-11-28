//! src-tauri/src/commands/sandbox_commands.rs
//! ──────────────────────────────────────────
//! Tauri IPC commands for sandboxed code execution:
//!   - run_code(language, source_code, stdin_input) → ExecutionResult
//!   - run_code_with_viz(language, source_code, stdin_input) → ExecutionResult + VizFrames
//!   - check_runtime_available(language) → bool
//!
//! Delegates to sandbox::runner with configured limits from app_config.

use crate::sandbox::runner::ExecutionResult;

#[tauri::command]
pub async fn run_code(language: String, source_code: String, stdin_input: Option<String>) -> Result<ExecutionResult, String> {
    Err("Not implemented yet".to_string())
}

#[tauri::command]
pub async fn run_code_with_viz(language: String, source_code: String, stdin_input: Option<String>) -> Result<ExecutionResult, String> {
    Err("Not implemented yet".to_string())
}

#[tauri::command]
pub async fn check_runtime_available(language: String) -> Result<bool, String> {
    Err("Not implemented yet".to_string())
}
