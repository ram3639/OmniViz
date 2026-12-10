//! src-tauri/src/ai/sidecar.rs
//! ───────────────────────────
//! Multi-instance local AI manager (llama-server processes on separate ports + offline Ollama).
//! Every model runs 100% offline once downloaded, starts/stops strictly on user demand,
//! and assigns a distinct TCP port whenever multiple models run simultaneously.

use std::path::{Path, PathBuf};
use std::process::Stdio;
use std::sync::Arc;
use tokio::net::TcpListener;
use tokio::process::Child;
use tokio::sync::Mutex;

/// Thread-safe handle to the sidecar manager, stored as Tauri managed state.
pub type SidecarState = Arc<Mutex<SidecarManager>>;

/// Creates a new SidecarState for Tauri .manage().
pub fn new_state() -> SidecarState {
    Arc::new(Mutex::new(SidecarManager::new()))
}

pub struct RunningInstance {
    pub child: Option<Child>,
    pub port: u16,
    pub model_path: String,
    pub display_name: String,
    pub active_model_name: String,
    pub using_ollama: bool,
}

/// Manages one or more active offline AI models on separate ports.
pub struct SidecarManager {
    pub instances: Vec<RunningInstance>,
    pub model_path: String,
    pub active_model_name: String,
    pub ctx_size: u32,
    pub threads: u32,
}

/// Resolve llama-server binary from app_data/bin (including subfolders), app exe folder, or PATH.
pub fn find_llama_server(app_bin_dir: Option<&Path>) -> Option<PathBuf> {
    let exe_name = if cfg!(windows) { "llama-server.exe" } else { "llama-server" };

    if let Some(dir) = app_bin_dir {
        let p = dir.join(exe_name);
        if p.exists() {
            return Some(p);
        }
        if let Ok(entries) = std::fs::read_dir(dir) {
            for entry in entries.flatten() {
                let sub = entry.path();
                if sub.is_dir() {
                    let nested = sub.join(exe_name);
                    if nested.exists() {
                        return Some(nested);
                    }
                }
            }
        }
    }
    if let Ok(cur) = std::env::current_exe() {
        if let Some(parent) = cur.parent() {
            for candidate in [parent.join(exe_name), parent.join("bin").join(exe_name), parent.join("resources").join(exe_name)] {
                if candidate.exists() {
                    return Some(candidate);
                }
            }
        }
    }
    if let Ok(path_env) = std::env::var("PATH") {
        for segment in std::env::split_paths(&path_env) {
            let candidate = segment.join(exe_name);
            if candidate.exists() {
                return Some(candidate);
            }
        }
    }
    None
}

/// Locate Ollama executable offline on Windows or PATH.
pub fn find_ollama() -> Option<PathBuf> {
    let exe_name = if cfg!(windows) { "ollama.exe" } else { "ollama" };
    if let Ok(path_env) = std::env::var("PATH") {
        for segment in std::env::split_paths(&path_env) {
            let candidate = segment.join(exe_name);
            if candidate.exists() {
                return Some(candidate);
            }
        }
    }
    #[cfg(windows)]
    {
        if let Ok(local_app) = std::env::var("LOCALAPPDATA") {
            let p = PathBuf::from(local_app).join("Programs").join("Ollama").join("ollama.exe");
            if p.exists() {
                return Some(p);
            }
        }
    }
    None
}

impl SidecarManager {
    pub fn new() -> Self {
        Self {
            instances: Vec::new(),
            model_path: String::new(),
            active_model_name: "local".to_string(),
            ctx_size: 4096,
            threads: 4,
        }
    }

    fn refresh_summary(&mut self) {
        if let Some(last) = self.instances.last() {
            self.model_path = last.display_name.clone();
            self.active_model_name = last.active_model_name.clone();
        } else {
            self.model_path.clear();
            self.active_model_name = "local".to_string();
        }
    }

    /// Start an offline Ollama-backed model on port 11434 (supports concurrent models cleanly).
    pub async fn start_ollama(
        &mut self,
        model_tag: &str,
        display_name: &str,
        gguf_path: Option<&str>,
    ) -> Result<u16, String> {
        if let Some(existing) = self
            .instances
            .iter()
            .find(|i| i.using_ollama && i.active_model_name.eq_ignore_ascii_case(model_tag))
        {
            return Ok(existing.port);
        }

        let client = reqwest::Client::builder()
            .timeout(std::time::Duration::from_secs(60))
            .build()
            .map_err(|e| format!("HTTP client error: {}", e))?;

        let tags_url = "http://127.0.0.1:11434/api/tags";
        if client.get(tags_url).send().await.is_err() {
            let ollama_bin = find_ollama()
                .ok_or_else(|| "Neither llama-server nor local Ollama runtime found on this device.".to_string())?;
            let mut cmd = tokio::process::Command::new(ollama_bin);
            cmd.arg("serve").stdout(Stdio::null()).stderr(Stdio::null());
            #[cfg(windows)]
            {
                const CREATE_NO_WINDOW: u32 = 0x08000000;
                cmd.creation_flags(CREATE_NO_WINDOW);
            }
            let _ = cmd.spawn();

            let mut ready = false;
            for _ in 0..15 {
                tokio::time::sleep(std::time::Duration::from_millis(600)).await;
                if client.get(tags_url).send().await.is_ok() {
                    ready = true;
                    break;
                }
            }
            if !ready {
                return Err("Could not reach local Ollama service on port 11434.".to_string());
            }
        }

        if let Some(path) = gguf_path {
            let ollama_bin = find_ollama()
                .ok_or_else(|| "Local Ollama executable not found to load GGUF model.".to_string())?;
            let tmp_dir = std::env::temp_dir();
            let modelfile = tmp_dir.join(format!("omniviz-{}.Modelfile", model_tag.replace(':', "-")));
            let content = format!("FROM \"{}\"\n", path.replace('\\', "/"));
            std::fs::write(&modelfile, content)
                .map_err(|e| format!("Failed writing Modelfile: {}", e))?;

            let mut create_cmd = tokio::process::Command::new(ollama_bin);
            create_cmd.args(["create", model_tag, "-f"]).arg(&modelfile);
            #[cfg(windows)]
            {
                const CREATE_NO_WINDOW: u32 = 0x08000000;
                create_cmd.creation_flags(CREATE_NO_WINDOW);
            }
            let out = create_cmd
                .output()
                .await
                .map_err(|e| format!("Failed registering local GGUF model offline: {}", e))?;
            std::fs::remove_file(&modelfile).ok();
            if !out.status.success() {
                let err = String::from_utf8_lossy(&out.stderr);
                return Err(format!("Offline model load failed: {}", err.trim()));
            }
        }

        let _ = client
            .post("http://127.0.0.1:11434/api/generate")
            .json(&serde_json::json!({
                "model": model_tag,
                "prompt": "",
                "keep_alive": "15m"
            }))
            .send()
            .await;

        self.instances.push(RunningInstance {
            child: None,
            port: 11434,
            model_path: gguf_path.unwrap_or(model_tag).to_string(),
            display_name: display_name.to_string(),
            active_model_name: model_tag.to_string(),
            using_ollama: true,
        });
        self.refresh_summary();
        Ok(11434)
    }

    /// Start a dedicated llama-server process on a newly allocated TCP port (multi-model safe!).
    pub async fn start(
        &mut self,
        model_path: &str,
        display_name: &str,
        app_bin_dir: Option<&Path>,
        threads: u32,
        ctx_size: u32,
    ) -> Result<u16, String> {
        if let Some(existing) = self
            .instances
            .iter()
            .find(|i| !i.using_ollama && i.model_path.eq_ignore_ascii_case(model_path))
        {
            return Ok(existing.port);
        }

        let listener = TcpListener::bind("127.0.0.1:0")
            .await
            .map_err(|e| format!("Failed to find free port: {}", e))?;
        let port = listener
            .local_addr()
            .map_err(|e| format!("Failed to get port: {}", e))?
            .port();
        drop(listener);

        let server_bin = find_llama_server(app_bin_dir)
            .unwrap_or_else(|| PathBuf::from(if cfg!(windows) { "llama-server.exe" } else { "llama-server" }));

        let mut cmd = tokio::process::Command::new(&server_bin);
        if let Some(parent) = server_bin.parent().filter(|p| !p.as_os_str().is_empty()) {
            cmd.current_dir(parent);
        }
        #[cfg(windows)]
        {
            const CREATE_NO_WINDOW: u32 = 0x08000000;
            cmd.creation_flags(CREATE_NO_WINDOW);
        }

        let mut child = cmd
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
            .map_err(|e| format!("Could not start local model runner ({}). Retry Start.", e))?;

        let client = reqwest::Client::builder()
            .timeout(std::time::Duration::from_secs(2))
            .build()
            .map_err(|e| format!("HTTP client error: {}", e))?;

        let health_url = format!("http://127.0.0.1:{}/health", port);
        let mut healthy = false;

        for _ in 1..=60 {
            tokio::time::sleep(std::time::Duration::from_secs(1)).await;
            if let Ok(resp) = client.get(&health_url).send().await {
                if resp.status().is_success() {
                    healthy = true;
                    break;
                }
            }
            if let Ok(Some(status)) = child.try_wait() {
                return Err(format!(
                    "Model runner exited with code {} during startup",
                    status.code().unwrap_or(-1)
                ));
            }
        }

        if !healthy {
            let _ = child.kill().await;
            return Err("Model startup timed out after 60 seconds".to_string());
        }

        self.ctx_size = ctx_size;
        self.threads = threads;
        self.instances.push(RunningInstance {
            child: Some(child),
            port,
            model_path: model_path.to_string(),
            display_name: display_name.to_string(),
            active_model_name: "local".to_string(),
            using_ollama: false,
        });
        self.refresh_summary();
        Ok(port)
    }

    /// Pick the best active model port & name for either coding tasks or general tutor/quiz tasks.
    pub fn pick_client_target(&self, prefer_coder: bool) -> Option<(u16, String)> {
        if self.instances.is_empty() {
            return None;
        }
        let is_coder_inst = |i: &RunningInstance| {
            let s = format!("{} {} {}", i.display_name, i.active_model_name, i.model_path).to_lowercase();
            s.contains("coder") || s.contains("code")
        };
        let chosen = if prefer_coder {
            self.instances.iter().find(|i| is_coder_inst(i)).or_else(|| self.instances.last())
        } else {
            self.instances.iter().find(|i| !is_coder_inst(i)).or_else(|| self.instances.last())
        };
        chosen.map(|i| (i.port, i.active_model_name.clone()))
    }

    /// Stop one specific active model by name/filename, or stop ALL if `target` is None.
    pub async fn stop_target(&mut self, target: Option<&str>) -> Result<(), String> {
        let client = reqwest::Client::builder()
            .timeout(std::time::Duration::from_secs(5))
            .build()
            .ok();

        let mut remaining = Vec::new();
        for mut inst in self.instances.drain(..) {
            let matches = match target {
                None => true,
                Some(t) => {
                    inst.display_name.eq_ignore_ascii_case(t)
                        || inst.active_model_name.eq_ignore_ascii_case(t)
                        || inst.model_path.to_lowercase().contains(&t.to_lowercase())
                }
            };
            if matches {
                if inst.using_ollama {
                    if let Some(ref c) = client {
                        let _ = c
                            .post("http://127.0.0.1:11434/api/generate")
                            .json(&serde_json::json!({
                                "model": inst.active_model_name,
                                "prompt": "",
                                "keep_alive": 0
                            }))
                            .send()
                            .await;
                    }
                }
                if let Some(ref mut child) = inst.child {
                    let _ = child.kill().await;
                }
            } else {
                remaining.push(inst);
            }
        }
        self.instances = remaining;
        self.refresh_summary();
        Ok(())
    }

    pub async fn stop(&mut self) -> Result<(), String> {
        self.stop_target(None).await
    }

    pub fn port(&self) -> u16 {
        self.instances.last().map(|i| i.port).unwrap_or(0)
    }

    pub fn is_running(&self) -> bool {
        !self.instances.is_empty()
    }
}
