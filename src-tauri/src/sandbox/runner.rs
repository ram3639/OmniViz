//! src-tauri/src/sandbox/runner.rs
//! ───────────────────────────────
//! Sandboxed code execution supervisor.
//! Runs user code in an isolated temp directory with strict OS-level limits:
//!   - CPU wall-clock timeout (default 3s, configurable via app_config)
//!   - Memory cap via Windows Job Objects (256MB for Java -Xmx)
//!   - Stdout cap: 5000 [VIZ_FRAME] events or 2MB
//!   - Process tree killed on timeout (infinite loop protection)
//!
//! Supports 3 language pipelines:
//!   Python  → portable python.exe <file.py>
//!   C/C++   → portable gcc/g++ -o out.exe <file.c> && out.exe
//!   Java    → portable javac <File.java> && java -Xmx256m <File>
//!
//! Returns ExecutionResult { stdout, stderr, viz_frames, exit_code, timed_out, duration_ms }

use serde::{Deserialize, Serialize};

/// Result of a sandboxed code execution.
#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct ExecutionResult {
    pub stdout: String,
    pub stderr: String,
    pub viz_frames: Vec<serde_json::Value>,
    pub exit_code: i32,
    pub timed_out: bool,
    pub duration_ms: u64,
}

/// Supported programming languages for code execution.
#[derive(Debug, Serialize, Deserialize, Clone, PartialEq)]
#[serde(rename_all = "lowercase")]
pub enum Language {
    Python,
    C,
    Cpp,
    Java,
}

// TODO: Implement run_code() with process spawning, Job Objects, and timeout
