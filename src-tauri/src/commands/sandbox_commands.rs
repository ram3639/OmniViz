//! src-tauri/src/commands/sandbox_commands.rs
//! ──────────────────────────────────────────
//! Tauri IPC commands for sandboxed code execution:
//!   - run_code(language, source_code, stdin_input) → ExecutionResult
//!   - run_code_with_viz(language, source_code, stdin_input) → ExecutionResult + VizFrames
//!   - check_runtime_available(language) → bool
//!
//! Delegates to sandbox::runner with configured limits from app_config.
//! Both run_code and run_code_with_viz use the same runner; the distinction
//! is semantic (with_viz expects [VIZ_FRAME] output from instrumented code).

use crate::sandbox::runner::{self, ExecutionResult, Language, SandboxConfig};

/// Execute user code in a sandboxed environment.
/// Returns stdout, stderr, exit_code, timeout status, and execution time.
#[tauri::command]
pub async fn run_code(
    language: String,
    source_code: String,
    stdin_input: Option<String>,
) -> Result<ExecutionResult, String> {
    let lang = Language::from_str(&language)?;
    let config = SandboxConfig::default();

    runner::run_code(
        &lang,
        &source_code,
        stdin_input.as_deref(),
        &config,
    ).await
}

/// Execute user code and capture [VIZ_FRAME] events for visualization.
/// Identical to run_code but semantically indicates the code is instrumented
/// with viz-sdk calls that emit [VIZ_FRAME] JSON on stdout.
#[tauri::command]
pub async fn run_code_with_viz(
    language: String,
    source_code: String,
    stdin_input: Option<String>,
) -> Result<ExecutionResult, String> {
    let lang = Language::from_str(&language)?;
    let config = SandboxConfig::default();

    runner::run_code(
        &lang,
        &source_code,
        stdin_input.as_deref(),
        &config,
    ).await
}

/// Check if the compiler/interpreter for a language is available on this system.
#[tauri::command]
pub async fn check_runtime_available(language: String) -> Result<bool, String> {
    let lang = Language::from_str(&language)?;
    Ok(runner::check_runtime(&lang).await)
}
