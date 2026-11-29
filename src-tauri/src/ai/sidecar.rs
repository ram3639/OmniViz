//! src-tauri/src/ai/sidecar.rs
//! ───────────────────────────
//! Manages the llama-server (llama.cpp) sidecar process lifecycle.
//! Detects a free TCP port, spawns llama-server with model/context/thread config,
//! health-checks until ready, and kills on idle timeout or app shutdown.
//! Only one .gguf model is ever loaded at a time (single active model rule).

use std::sync::Arc;
use std::process::Stdio;
use tokio::sync::Mutex;
use tokio::process::Child;
use tokio::net::TcpListener;

/// Thread-safe handle to the sidecar manager, stored as Tauri managed state.
pub type SidecarState = Arc<Mutex<SidecarManager>>;

/// Creates a new SidecarState for Tauri .manage().
pub fn new_state() -> SidecarState {
    Arc::new(Mutex::new(SidecarManager::new()))
}

/// Manages a single llama-server child process.
pub struct SidecarManager {
    child: Option<Child>,
    port: u16,
    pub model_path: String,
    is_ready: bool,
    pub ctx_size: u32,
    pub threads: u32,
}

impl SidecarManager {
    pub fn new() -> Self {
        Self {
            child: None,
            port: 0,
            model_path: String::new(),
            is_ready: false,
            ctx_size: 4096,
            threads: 8,
        }
    }

    /// Start llama-server with the given model. Returns the port on success.
    pub async fn start(
        &mut self,
        model_path: &str,
        threads: u32,
        ctx_size: u32,
    ) -> Result<u16, String> {
        // If already running, stop first
        if self.is_ready {
            self.stop().await?;
        }

        // Find a free TCP port
        let listener = TcpListener::bind("127.0.0.1:0")
            .await
            .map_err(|e| format!("Failed to find free port: {}", e))?;
        let port = listener.local_addr()
            .map_err(|e| format!("Failed to get port: {}", e))?
            .port();
        drop(listener); // Release so llama-server can bind

        println!("[OmniViz AI] Starting llama-server on port {} with model: {}", port, model_path);

        // Spawn llama-server
        let child = tokio::process::Command::new("llama-server")
            .args([
                "--model", model_path,
                "--port", &port.to_string(),
                "--ctx-size", &ctx_size.to_string(),
                "--threads", &threads.to_string(),
                "-ctk", "q8_0",
                "-ctv", "q8_0",
                "--no-mmap",
            ])
            .stdout(Stdio::piped())
            .stderr(Stdio::piped())
            .spawn()
            .map_err(|e| format!(
                "Failed to start llama-server: {}. Is it installed and in PATH?", e
            ))?;

        self.child = Some(child);
        self.port = port;
        self.model_path = model_path.to_string();
        self.ctx_size = ctx_size;
        self.threads = threads;

        // Health-check loop: GET /health until ready (max 60 retries, 1s apart)
        let client = reqwest::Client::builder()
            .timeout(std::time::Duration::from_secs(2))
            .build()
            .map_err(|e| format!("HTTP client error: {}", e))?;

        let health_url = format!("http://127.0.0.1:{}/health", port);

        for attempt in 1..=60 {
            tokio::time::sleep(std::time::Duration::from_secs(1)).await;

            match client.get(&health_url).send().await {
                Ok(resp) if resp.status().is_success() => {
                    println!("[OmniViz AI] llama-server ready after {} seconds", attempt);
                    self.is_ready = true;
                    return Ok(port);
                }
                Ok(_) => {
                    // Server responded but not healthy yet
                }
                Err(_) => {
                    // Connection refused — still starting
                }
            }

            // Check if child process died
            if let Some(ref mut child) = self.child {
                if let Ok(Some(status)) = child.try_wait() {
                    self.child = None;
                    return Err(format!(
                        "llama-server exited with code {} during startup", 
                        status.code().unwrap_or(-1)
                    ));
                }
            }
        }

        // Timed out — kill and report
        self.stop().await.ok();
        Err("llama-server health check timed out after 60 seconds".to_string())
    }

    /// Stop the llama-server process.
    pub async fn stop(&mut self) -> Result<(), String> {
        if let Some(ref mut child) = self.child {
            let _ = child.kill().await;
            println!("[OmniViz AI] llama-server stopped");
        }
        self.child = None;
        self.is_ready = false;
        Ok(())
    }

    /// Get the port the server is listening on.
    pub fn port(&self) -> u16 {
        self.port
    }

    /// Check if the server is running and ready.
    pub fn is_running(&self) -> bool {
        self.is_ready
    }
}
