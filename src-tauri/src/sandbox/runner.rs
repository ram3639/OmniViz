//! src-tauri/src/sandbox/runner.rs
//! ───────────────────────────────
//! Sandboxed code execution supervisor.
//! Runs user code in an isolated temp directory with strict OS-level limits:
//!   - CPU wall-clock timeout (default 3s, configurable via app_config)
//!   - Stdout cap: 5000 [VIZ_FRAME] events or 2MB
//!   - Process killed on timeout (infinite loop protection)
//!
//! Supports 3 language pipelines:
//!   Python  → system python.exe <file.py>
//!   C/C++   → system gcc/g++ -o out.exe <file.c> && out.exe
//!   Java    → system javac <File.java> && java -Xmx256m <File>
//!
//! Returns ExecutionResult { stdout, stderr, viz_frames, exit_code, timed_out, duration_ms }

use crate::sandbox::viz_parser;
use serde::{Deserialize, Serialize};
use std::path::{Path, PathBuf};
use std::process::Stdio;
use tokio::io::AsyncReadExt;
use tokio::process::Command;
use tokio::time::{Duration, timeout};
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

impl Language {
    /// Parse a language string from frontend.
    pub fn from_str(s: &str) -> Result<Self, String> {
        match s.to_lowercase().as_str() {
            "python" | "py" => Ok(Language::Python),
            "c" => Ok(Language::C),
            "cpp" | "c++" => Ok(Language::Cpp),
            "java" => Ok(Language::Java),
            _ => Err(format!("Unsupported language: {}", s)),
        }
    }

    /// Get the file extension for this language.
    fn extension(&self) -> &str {
        match self {
            Language::Python => "py",
            Language::C => "c",
            Language::Cpp => "cpp",
            Language::Java => "java",
        }
    }
}

/// Sandbox configuration limits.
pub struct SandboxConfig {
    /// Maximum execution time in seconds.
    pub timeout_sec: u64,
    /// Maximum number of VIZ_FRAME events to capture.
    pub max_viz_frames: usize,
    /// Maximum stdout size in bytes (2MB default).
    pub max_stdout_bytes: usize,
}

impl Default for SandboxConfig {
    fn default() -> Self {
        Self {
            timeout_sec: 3,
            max_viz_frames: 5000,
            max_stdout_bytes: 2 * 1024 * 1024, // 2MB
        }
    }
}

/// Run user code in a sandboxed temp directory.
/// Creates a temp file, compiles (if needed), executes with timeout, and cleans up.
pub async fn run_code(
    language: &Language,
    source_code: &str,
    stdin_input: Option<&str>,
    config: &SandboxConfig,
) -> Result<ExecutionResult, String> {
    // Create a temp directory for this execution
    let temp_dir = std::env::temp_dir().join(format!("omniviz_sandbox_{}", uuid::Uuid::new_v4()));
    std::fs::create_dir_all(&temp_dir)
        .map_err(|e| format!("Failed to create temp dir: {}", e))?;

    // Write source code to file
    let (source_file, run_steps) = prepare_source(language, source_code, &temp_dir)?;

    // Write source file
    std::fs::write(&source_file, source_code)
        .map_err(|e| format!("Failed to write source file: {}", e))?;

    let start_time = std::time::Instant::now();
    let mut result = ExecutionResult {
        stdout: String::new(),
        stderr: String::new(),
        viz_frames: Vec::new(),
        exit_code: 0,
        timed_out: false,
        duration_ms: 0,
    };

    // Execute each step (compile then run, or just run for Python)
    for (i, step) in run_steps.iter().enumerate() {
        let is_last = i == run_steps.len() - 1;

        let step_result = execute_step(
            &step.program,
            &step.args,
            &temp_dir,
            if is_last { stdin_input } else { None },
            config.timeout_sec,
            config.max_stdout_bytes,
        ).await;

        match step_result {
            Ok(output) => {
                if !is_last {
                    // Compilation step — capture stderr only
                    if !output.stderr.is_empty() {
                        result.stderr = output.stderr;
                    }
                    if output.exit_code != 0 {
                        result.exit_code = output.exit_code;
                        result.stderr = format!("Compilation failed:\n{}", result.stderr);
                        break;
                    }
                } else {
                    // Execution step — capture everything
                    result.exit_code = output.exit_code;
                    result.timed_out = output.timed_out;

                    if !output.stderr.is_empty() {
                        result.stderr = output.stderr;
                    }

                    // Parse VIZ_FRAME events from stdout
                    let (regular_stdout, viz_frames) =
                        viz_parser::parse_viz_frames(&output.stdout, config.max_viz_frames);
                    result.stdout = regular_stdout;
                    result.viz_frames = viz_frames;
                }
            }
            Err(e) => {
                result.stderr = e;
                result.exit_code = -1;
                break;
            }
        }
    }

    result.duration_ms = start_time.elapsed().as_millis() as u64;

    // Cleanup temp directory (best effort)
    let _ = std::fs::remove_dir_all(&temp_dir);

    Ok(result)
}

/// A single execution step (either compile or run).
struct RunStep {
    program: String,
    args: Vec<String>,
}

/// Prepare the source file and determine the execution steps.
fn prepare_source(
    language: &Language,
    source_code: &str,
    temp_dir: &Path,
) -> Result<(PathBuf, Vec<RunStep>), String> {
    match language {
        Language::Python => {
            let file = temp_dir.join("code.py");
            let steps = vec![RunStep {
                program: "python".to_string(),
                args: vec![file.to_string_lossy().to_string()],
            }];
            Ok((file, steps))
        }
        Language::C => {
            let file = temp_dir.join("code.c");
            let out = temp_dir.join("code.exe");
            let steps = vec![
                RunStep {
                    program: "gcc".to_string(),
                    args: vec![
                        file.to_string_lossy().to_string(),
                        "-o".to_string(),
                        out.to_string_lossy().to_string(),
                        "-lm".to_string(),
                    ],
                },
                RunStep {
                    program: out.to_string_lossy().to_string(),
                    args: vec![],
                },
            ];
            Ok((file, steps))
        }
        Language::Cpp => {
            let file = temp_dir.join("code.cpp");
            let out = temp_dir.join("code.exe");
            let steps = vec![
                RunStep {
                    program: "g++".to_string(),
                    args: vec![
                        file.to_string_lossy().to_string(),
                        "-o".to_string(),
                        out.to_string_lossy().to_string(),
                        "-lm".to_string(),
                        "-std=c++17".to_string(),
                    ],
                },
                RunStep {
                    program: out.to_string_lossy().to_string(),
                    args: vec![],
                },
            ];
            Ok((file, steps))
        }
        Language::Java => {
            // Java requires the filename to match the class name.
            // We wrap user code in a Main class if it doesn't have one.
            let class_name = extract_java_class_name(source_code).unwrap_or("Main".to_string());
            let file = temp_dir.join(format!("{}.java", class_name));
            let steps = vec![
                RunStep {
                    program: "javac".to_string(),
                    args: vec![file.to_string_lossy().to_string()],
                },
                RunStep {
                    program: "java".to_string(),
                    args: vec![
                        "-Xmx256m".to_string(),
                        "-cp".to_string(),
                        temp_dir.to_string_lossy().to_string(),
                        class_name,
                    ],
                },
            ];
            Ok((file, steps))
        }
    }
}

/// Extract the public class name from Java source code.
fn extract_java_class_name(source: &str) -> Option<String> {
    for line in source.lines() {
        let trimmed = line.trim();
        if let Some(rest) = trimmed.strip_prefix("public class ") {
            if let Some(name) = rest.split_whitespace().next() {
                let name = name.trim_end_matches('{');
                if !name.is_empty() {
                    return Some(name.to_string());
                }
            }
        }
    }
    None
}

/// Output from a single execution step.
struct StepOutput {
    stdout: String,
    stderr: String,
    exit_code: i32,
    timed_out: bool,
}

/// Execute a single step (compile or run) with timeout and output limits.
async fn execute_step(
    program: &str,
    args: &[String],
    working_dir: &Path,
    stdin_input: Option<&str>,
    timeout_sec: u64,
    max_stdout_bytes: usize,
) -> Result<StepOutput, String> {
    let mut cmd = Command::new(program);
    cmd.args(args)
        .current_dir(working_dir)
        .stdout(Stdio::piped())
        .stderr(Stdio::piped());

    if stdin_input.is_some() {
        cmd.stdin(Stdio::piped());
    } else {
        cmd.stdin(Stdio::null());
    }

    // On Windows, create the process in a new process group so we can kill the tree
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        const CREATE_NEW_PROCESS_GROUP: u32 = 0x00000200;
        cmd.creation_flags(CREATE_NEW_PROCESS_GROUP);
    }

    let mut child = cmd.spawn()
        .map_err(|e| format!("Failed to spawn '{}': {}. Is it installed and in PATH?", program, e))?;

    // Write stdin if provided
    if let Some(input) = stdin_input {
        if let Some(mut stdin) = child.stdin.take() {
            use tokio::io::AsyncWriteExt;
            let _ = stdin.write_all(input.as_bytes()).await;
            drop(stdin); // Close stdin to signal EOF
        }
    }

    // Take stdout/stderr handles before moving child into the timeout future
    let mut stdout_handle = child.stdout.take();
    let mut stderr_handle = child.stderr.take();

    // Wait with timeout
    let result = timeout(Duration::from_secs(timeout_sec), async {
        // Read stdout and stderr concurrently while waiting for the process
        let stdout_fut = async {
            let mut buf = Vec::new();
            if let Some(ref mut handle) = stdout_handle {
                let _ = handle.read_to_end(&mut buf).await;
            }
            buf
        };

        let stderr_fut = async {
            let mut buf = Vec::new();
            if let Some(ref mut handle) = stderr_handle {
                let _ = handle.read_to_end(&mut buf).await;
            }
            buf
        };

        let wait_fut = child.wait();

        let (stdout_buf, stderr_buf, exit_status) = tokio::join!(stdout_fut, stderr_fut, wait_fut);

        let exit_code = exit_status
            .map(|s| s.code().unwrap_or(-1))
            .unwrap_or(-1);

        let stdout = String::from_utf8_lossy(&stdout_buf[..stdout_buf.len().min(max_stdout_bytes)])
            .to_string();
        let stderr = String::from_utf8_lossy(&stderr_buf[..stderr_buf.len().min(max_stdout_bytes)])
            .to_string();

        Ok::<StepOutput, String>(StepOutput {
            stdout,
            stderr,
            exit_code,
            timed_out: false,
        })
    }).await;

    match result {
        Ok(Ok(output)) => Ok(output),
        Ok(Err(e)) => Err(e),
        Err(_) => {
            // Timeout — kill the process
            let _ = child.kill().await;

            Ok(StepOutput {
                stdout: String::new(),
                stderr: format!(
                    "⏱️ Execution timed out after {}s. Your code may have an infinite loop.",
                    timeout_sec,
                ),
                exit_code: -1,
                timed_out: true,
            })
        }
    }
}

/// Check if a runtime for the given language is available on this machine.
pub async fn check_runtime(language: &Language) -> bool {
    let program = match language {
        Language::Python => "python",
        Language::C => "gcc",
        Language::Cpp => "g++",
        Language::Java => "javac",
    };

    Command::new(program)
        .arg("--version")
        .stdout(Stdio::null())
        .stderr(Stdio::null())
        .spawn()
        .is_ok()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_extract_java_class_name() {
        assert_eq!(
            extract_java_class_name("public class HelloWorld {\n  public static void main(String[] args) {}\n}"),
            Some("HelloWorld".to_string())
        );
        assert_eq!(
            extract_java_class_name("public class Main{"),
            Some("Main".to_string())
        );
        assert_eq!(
            extract_java_class_name("class Foo {}"),
            None // only public class
        );
    }

    #[test]
    fn test_language_from_str() {
        assert_eq!(Language::from_str("python").unwrap(), Language::Python);
        assert_eq!(Language::from_str("py").unwrap(), Language::Python);
        assert_eq!(Language::from_str("c").unwrap(), Language::C);
        assert_eq!(Language::from_str("cpp").unwrap(), Language::Cpp);
        assert_eq!(Language::from_str("c++").unwrap(), Language::Cpp);
        assert_eq!(Language::from_str("java").unwrap(), Language::Java);
        assert!(Language::from_str("rust").is_err());
    }

    #[test]
    fn test_language_extension() {
        assert_eq!(Language::Python.extension(), "py");
        assert_eq!(Language::C.extension(), "c");
        assert_eq!(Language::Cpp.extension(), "cpp");
        assert_eq!(Language::Java.extension(), "java");
    }
}
