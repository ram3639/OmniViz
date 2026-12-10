//! src-tauri/src/commands/ai_commands.rs
//! ─────────────────────────────────────
//! Tauri IPC commands for the local AI engine, in-app model + llama-server runtime
//! installer with download cancellation, and document/PDF text extraction.

use crate::ai::client::{AiClient, ChatMessage};
use crate::ai::sidecar::{find_llama_server, find_ollama, SidecarState};
use flate2::read::ZlibDecoder;
use std::io::Read;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Arc;
use tauri::{Emitter, Manager, State};

/// Shared cancellation flag for active model/runtime downloads.
pub struct DownloadControl(pub Arc<AtomicBool>);

impl DownloadControl {
    pub fn new() -> Self {
        Self(Arc::new(AtomicBool::new(false)))
    }
}

async fn get_client_for_task(sidecar: &State<'_, SidecarState>, prefer_coder: bool) -> Result<AiClient, String> {
    let mgr = sidecar.lock().await;
    let (port, model_name) = mgr
        .pick_client_target(prefer_coder)
        .ok_or_else(|| "AI model not running. Open AI Models and click Start on a model.".to_string())?;
    Ok(AiClient::with_model(port, &model_name))
}

#[tauri::command]
pub async fn ai_chat(
    messages: Vec<serde_json::Value>,
    system_prompt: Option<String>,
    temperature: Option<f32>,
    sidecar: State<'_, SidecarState>,
) -> Result<String, String> {
    let is_code_task = system_prompt
        .as_deref()
        .is_some_and(|s| s.to_lowercase().contains("algorithmic") || s.to_lowercase().contains("code"));
    let client = get_client_for_task(&sidecar, is_code_task).await?;
    let chat_messages: Vec<ChatMessage> = messages
        .iter()
        .map(|m| ChatMessage {
            role: m.get("role").and_then(|v| v.as_str()).unwrap_or("user").to_string(),
            content: m.get("content").and_then(|v| v.as_str()).unwrap_or("").to_string(),
        })
        .collect();

    client
        .chat(chat_messages, system_prompt.as_deref(), temperature.unwrap_or(0.7), 1024)
        .await
}

#[tauri::command]
pub async fn ai_generate_quiz(
    chunks: Vec<String>,
    num_questions: i32,
    covered_concepts: Vec<String>,
    difficulty: Option<String>,
    sidecar: State<'_, SidecarState>,
) -> Result<serde_json::Value, String> {
    let client = get_client_for_task(&sidecar, false).await?;
    client
        .generate_quiz(chunks, num_questions, covered_concepts, difficulty.as_deref())
        .await
}

#[tauri::command]
pub async fn ai_inject_viz(
    source_code: String,
    language: String,
    sidecar: State<'_, SidecarState>,
) -> Result<String, String> {
    let client = get_client_for_task(&sidecar, true).await?;
    client.inject_viz(&source_code, &language).await
}

#[tauri::command]
pub async fn ai_tutor_hint(
    module_id: String,
    error_context: String,
    attempt_num: i32,
    sidecar: State<'_, SidecarState>,
) -> Result<String, String> {
    let client = get_client_for_task(&sidecar, true).await?;
    client.generate_hint(&module_id, &error_context, attempt_num).await
}

#[tauri::command]
pub async fn ai_prove_it(
    module_id: String,
    sidecar: State<'_, SidecarState>,
) -> Result<serde_json::Value, String> {
    let client = get_client_for_task(&sidecar, false).await?;
    client.prove_it(&module_id).await
}

#[tauri::command]
pub async fn ai_status(
    sidecar: State<'_, SidecarState>,
    app_handle: tauri::AppHandle,
) -> Result<serde_json::Value, String> {
    let mgr = sidecar.lock().await;
    let bin_dir = app_handle
        .path()
        .app_data_dir()
        .ok()
        .map(|d| d.join("bin"));
    let models_dir = app_handle
        .path()
        .app_data_dir()
        .ok()
        .map(|d| d.join("models"));
    let runtime_bin = find_llama_server(bin_dir.as_deref());
    let active_models: Vec<serde_json::Value> = mgr
        .instances
        .iter()
        .map(|i| {
            serde_json::json!({
                "display_name": i.display_name,
                "active_model_name": i.active_model_name,
                "port": i.port,
                "using_ollama": i.using_ollama,
            })
        })
        .collect();

    Ok(serde_json::json!({
        "model_loaded": mgr.is_running(),
        "port": if mgr.is_running() { Some(mgr.port()) } else { None },
        "model_name": if mgr.model_path.is_empty() {
            "None".to_string()
        } else {
            mgr.model_path.clone()
        },
        "active_models": active_models,
        "ctx_size": mgr.ctx_size,
        "threads": mgr.threads,
        "runtime_ready": runtime_bin.is_some(),
        "runtime_path": runtime_bin.map(|p| p.to_string_lossy().to_string()),
        "models_dir": models_dir.map(|p| p.to_string_lossy().to_string()),
    }))
}

#[tauri::command]
pub async fn get_recommended_models() -> Result<Vec<serde_json::Value>, String> {
    Ok(vec![
        serde_json::json!({
            "id": "qwen25-1.5b",
            "name": "Qwen 2.5 1.5B Instruct (Q4_K_M)",
            "filename": "Qwen2.5-1.5B-Instruct-Q4_K_M.gguf",
            "size_label": "1.12 GB",
            "required": true,
            "required_role": "Required Model #1 — Tutor, Document Q&A & Quiz Generator",
            "compat_badge": "REQUIRED · Tutor & Quiz",
            "description": "Powers offline quiz generation, PDF comprehension, and step explanations.",
            "download_url": "https://huggingface.co/Qwen/Qwen2.5-1.5B-Instruct-GGUF/resolve/main/qwen2.5-1.5b-instruct-q4_k_m.gguf"
        }),
        serde_json::json!({
            "id": "qwen25-coder-1.5b",
            "name": "Qwen 2.5 Coder 1.5B Instruct (Q4_K_M)",
            "filename": "Qwen2.5-Coder-1.5B-Instruct-Q4_K_M.gguf",
            "size_label": "1.12 GB",
            "required": true,
            "required_role": "Required Model #2 — Code Lab Verification & Hints",
            "compat_badge": "REQUIRED · Code Lab",
            "description": "Verifies student code submissions, provides hints, and translates Algo Studio code.",
            "download_url": "https://huggingface.co/Qwen/Qwen2.5-Coder-1.5B-Instruct-GGUF/resolve/main/qwen2.5-coder-1.5b-instruct-q4_k_m.gguf"
        }),
        serde_json::json!({
            "id": "smollm2-360m",
            "name": "SmolLM2 360M Instruct (Q4_K_M)",
            "filename": "SmolLM2-360M-Instruct-Q4_K_M.gguf",
            "size_label": "0.27 GB",
            "required": false,
            "compat_badge": "Optional · 4GB+ Low-RAM",
            "description": "Ultra-lightweight CPU fallback model for low-memory laptops.",
            "download_url": "https://huggingface.co/bartowski/SmolLM2-360M-Instruct-GGUF/resolve/main/SmolLM2-360M-Instruct-Q4_K_M.gguf"
        }),
        serde_json::json!({
            "id": "llama32-1b",
            "name": "Llama 3.2 1B Instruct (Q4_K_M)",
            "filename": "Llama-3.2-1B-Instruct-Q4_K_M.gguf",
            "size_label": "0.81 GB",
            "required": false,
            "compat_badge": "Optional · 6GB+ RAM",
            "description": "Compact CPU-ready assistant for offline explanations and study quizzes.",
            "download_url": "https://huggingface.co/bartowski/Llama-3.2-1B-Instruct-GGUF/resolve/main/Llama-3.2-1B-Instruct-Q4_K_M.gguf"
        }),
        serde_json::json!({
            "id": "qwen25-3b",
            "name": "Qwen 2.5 3B Instruct (Q4_K_M)",
            "filename": "Qwen2.5-3B-Instruct-Q4_K_M.gguf",
            "size_label": "2.10 GB",
            "required": false,
            "compat_badge": "Optional · 12GB+ RAM",
            "description": "Higher accuracy reasoning, document Q&A, and coding validation.",
            "download_url": "https://huggingface.co/Qwen/Qwen2.5-3B-Instruct-GGUF/resolve/main/qwen2.5-3b-instruct-q4_k_m.gguf"
        }),
    ])
}

#[derive(Clone)]
struct DiscoveredModel {
    filename: String,
    display_name: String,
    size_bytes: u64,
    path: std::path::PathBuf,
    source: String,
    managed: bool,
    ollama_tag: Option<String>,
}

fn scan_gguf_dir(
    dir: &std::path::Path,
    source: &str,
    managed: bool,
    out: &mut Vec<DiscoveredModel>,
) {
    if !dir.exists() {
        return;
    }
    if let Ok(entries) = std::fs::read_dir(dir) {
        for entry in entries.flatten() {
            let path = entry.path();
            if path.extension().is_some_and(|ext| ext.eq_ignore_ascii_case("gguf")) {
                let size_bytes = entry.metadata().map(|m| m.len()).unwrap_or(0);
                if size_bytes < 1024 * 1024 {
                    continue;
                }
                let filename = path
                    .file_name()
                    .map(|n| n.to_string_lossy().to_string())
                    .unwrap_or_default();
                if !out.iter().any(|m| m.path == path || m.filename.eq_ignore_ascii_case(&filename)) {
                    out.push(DiscoveredModel {
                        display_name: filename.clone(),
                        filename,
                        size_bytes,
                        path,
                        source: source.to_string(),
                        managed,
                        ollama_tag: None,
                    });
                }
            }
        }
    }
}

fn scan_ollama_manifests_rec(
    dir: &std::path::Path,
    blobs_dir: &std::path::Path,
    base_dir: &std::path::Path,
    out: &mut Vec<DiscoveredModel>,
) {
    let Ok(entries) = std::fs::read_dir(dir) else { return };
    for entry in entries.flatten() {
        let p = entry.path();
        if p.is_dir() {
            scan_ollama_manifests_rec(&p, blobs_dir, base_dir, out);
        } else if p.is_file() {
            if let Ok(raw) = std::fs::read_to_string(&p) {
                if let Ok(json) = serde_json::from_str::<serde_json::Value>(&raw) {
                    if let Some(layers) = json.get("layers").and_then(|v| v.as_array()) {
                        for layer in layers {
                            let mt = layer.get("mediaType").and_then(|v| v.as_str()).unwrap_or("");
                            if mt.contains("ollama.image.model") {
                                if let Some(digest) = layer.get("digest").and_then(|v| v.as_str()) {
                                    let blob_name = digest.replace(':', "-");
                                    let blob_path = blobs_dir.join(&blob_name);
                                    if blob_path.exists() {
                                        let rel = p.strip_prefix(base_dir).unwrap_or(&p);
                                        let parts: Vec<String> = rel
                                            .components()
                                            .map(|c| c.as_os_str().to_string_lossy().to_string())
                                            .collect();
                                        let model_tag = if parts.len() >= 2 {
                                            format!("{}:{}", parts[parts.len() - 2], parts[parts.len() - 1])
                                        } else {
                                            parts.join("-")
                                        };
                                        let size_bytes = std::fs::metadata(&blob_path).map(|m| m.len()).unwrap_or(0);
                                        let filename = format!("{}.gguf", model_tag.replace(':', "-"));
                                        if !out.iter().any(|m| m.path == blob_path) {
                                            out.push(DiscoveredModel {
                                                filename,
                                                display_name: format!("{} (Offline Ollama)", model_tag),
                                                size_bytes,
                                                path: blob_path,
                                                source: "ollama".to_string(),
                                                managed: false,
                                                ollama_tag: Some(model_tag),
                                            });
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}

fn discover_all_models(app_handle: &tauri::AppHandle) -> Vec<DiscoveredModel> {
    let mut found = Vec::new();
    if let Ok(app_data) = app_handle.path().app_data_dir() {
        let managed_dir = app_data.join("models");
        std::fs::create_dir_all(&managed_dir).ok();
        scan_gguf_dir(&managed_dir, "omniviz", true, &mut found);
    }
    if let Ok(exe) = std::env::current_exe() {
        if let Some(parent) = exe.parent() {
            scan_gguf_dir(&parent.join("models"), "portable", false, &mut found);
        }
    }
    if let Ok(home) = std::env::var("USERPROFILE") {
        let home_path = std::path::PathBuf::from(&home);
        scan_gguf_dir(&home_path.join("models"), "local", false, &mut found);
        scan_gguf_dir(&home_path.join("Downloads"), "downloads", false, &mut found);
        let ollama_root = home_path.join(".ollama").join("models");
        let manifests_dir = ollama_root.join("manifests");
        let blobs_dir = ollama_root.join("blobs");
        if manifests_dir.exists() && blobs_dir.exists() {
            scan_ollama_manifests_rec(&manifests_dir, &blobs_dir, &manifests_dir, &mut found);
        }
    }
    found
}

#[tauri::command]
pub async fn list_installed_models(
    app_handle: tauri::AppHandle,
) -> Result<Vec<serde_json::Value>, String> {
    let list = discover_all_models(&app_handle)
        .into_iter()
        .map(|m| {
            serde_json::json!({
                "filename": m.filename,
                "display_name": m.display_name,
                "size_bytes": m.size_bytes,
                "path": m.path.to_string_lossy().to_string(),
                "source": m.source,
                "managed": m.managed,
            })
        })
        .collect();
    Ok(list)
}

#[tauri::command]
pub async fn cancel_model_download(
    cancel_ctrl: State<'_, DownloadControl>,
) -> Result<bool, String> {
    cancel_ctrl.0.store(true, Ordering::Relaxed);
    Ok(true)
}

async fn ensure_llama_runtime_internal(
    bin_dir: &std::path::Path,
    cancel_ctrl: &Arc<AtomicBool>,
    app_handle: &tauri::AppHandle,
) -> Result<std::path::PathBuf, String> {
    if let Some(existing) = find_llama_server(Some(bin_dir)) {
        return Ok(existing);
    }
    std::fs::create_dir_all(bin_dir).map_err(|e| format!("Failed to create bin dir: {}", e))?;
    cancel_ctrl.store(false, Ordering::Relaxed);

    let client = reqwest::Client::builder()
        .user_agent("OmniViz-RuntimeInstaller/0.1")
        .timeout(std::time::Duration::from_secs(300))
        .build()
        .map_err(|e| format!("HTTP error: {}", e))?;

    // Resolve latest release tag via HTML redirect (avoids GitHub 60/hr unauthenticated API limit)
    let latest_resp = client
        .get("https://github.com/ggml-org/llama.cpp/releases/latest")
        .send()
        .await
        .map_err(|e| format!("Could not reach llama.cpp releases: {}", e))?;
    let final_url = latest_resp.url().to_string();
    let tag = final_url
        .rsplit('/')
        .next()
        .filter(|s| !s.is_empty() && *s != "latest")
        .ok_or_else(|| "Could not determine latest llama.cpp release tag.".to_string())?
        .to_string();

    let expanded_url = format!("https://github.com/ggml-org/llama.cpp/releases/expanded_assets/{}", tag);
    let html = client
        .get(&expanded_url)
        .send()
        .await
        .map_err(|e| format!("Could not read release assets: {}", e))?
        .text()
        .await
        .map_err(|e| format!("Failed parsing release assets: {}", e))?;

    let mut matched_href: Option<String> = None;
    for part in html.split('"') {
        let lower = part.to_lowercase();
        if lower.contains("/releases/download/") && lower.contains("win") && lower.contains("x64") && lower.ends_with(".zip") {
            let url = if part.starts_with("http") {
                part.to_string()
            } else {
                format!("https://github.com{}", part)
            };
            if lower.contains("cpu") || lower.contains("avx2") {
                matched_href = Some(url);
                break;
            }
            if matched_href.is_none() {
                matched_href = Some(url);
            }
        }
    }

    let asset_url = matched_href.ok_or_else(|| {
        "Offline runner not found on this PC. Install Ollama or retry with internet for first-time runner setup.".to_string()
    })?;

    let zip_path = bin_dir.join("llama-runtime.zip");
    let mut resp = client
        .get(&asset_url)
        .send()
        .await
        .map_err(|e| format!("Failed downloading local runner: {}", e))?;

    if !resp.status().is_success() {
        return Err(format!("Could not prepare local model runner (HTTP {}). Check internet and retry.", resp.status()));
    }

    let total_bytes = resp.content_length().unwrap_or(0);
    let mut downloaded: u64 = 0;
    let mut file = tokio::fs::File::create(&zip_path)
        .await
        .map_err(|e| format!("Temp file error: {}", e))?;

    let mut last_pct: i64 = -1;
    while let Some(chunk) = resp.chunk().await.map_err(|e| format!("Stream error: {}", e))? {
        if cancel_ctrl.load(Ordering::Relaxed) {
            drop(file);
            std::fs::remove_file(&zip_path).ok();
            return Err("Download cancelled by user.".to_string());
        }
        tokio::io::AsyncWriteExt::write_all(&mut file, &chunk)
            .await
            .map_err(|e| format!("Write error: {}", e))?;
        downloaded += chunk.len() as u64;
        let pct = if total_bytes > 0 { ((downloaded as f64 / total_bytes as f64) * 100.0) as i64 } else { 0 };
        if pct != last_pct {
            last_pct = pct;
            let _ = app_handle.emit("model-download-progress", serde_json::json!({
                "filename": "Preparing Local AI Runner...",
                "downloaded": downloaded,
                "total": total_bytes,
                "percent": pct,
            }));
        }
    }

    tokio::io::AsyncWriteExt::flush(&mut file).await.ok();
    drop(file);

    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        const CREATE_NO_WINDOW: u32 = 0x08000000;
        let status = std::process::Command::new("powershell")
            .creation_flags(CREATE_NO_WINDOW)
            .args([
                "-NoProfile",
                "-Command",
                &format!(
                    "Expand-Archive -Path '{}' -DestinationPath '{}' -Force",
                    zip_path.display(),
                    bin_dir.display()
                ),
            ])
            .status()
            .map_err(|e| format!("Extraction failed: {}", e))?;
        std::fs::remove_file(&zip_path).ok();
        if !status.success() {
            return Err("Failed extracting local AI runner.".to_string());
        }
    }

    find_llama_server(Some(bin_dir))
        .ok_or_else(|| "Local runner extracted but binary could not be located.".to_string())
}

#[tauri::command]
pub async fn install_llama_runtime(
    cancel_ctrl: State<'_, DownloadControl>,
    app_handle: tauri::AppHandle,
) -> Result<serde_json::Value, String> {
    let bin_dir = app_handle
        .path()
        .app_data_dir()
        .map_err(|e| format!("Failed to resolve app data dir: {}", e))?
        .join("bin");
    let server = ensure_llama_runtime_internal(&bin_dir, &cancel_ctrl.0, &app_handle).await?;
    Ok(serde_json::json!({
        "installed": true,
        "path": server.to_string_lossy().to_string(),
    }))
}

#[tauri::command]
pub async fn install_model_from_catalog(
    filename: String,
    download_url: String,
    cancel_ctrl: State<'_, DownloadControl>,
    app_handle: tauri::AppHandle,
) -> Result<serde_json::Value, String> {
    if !download_url.starts_with("https://") {
        return Err("Model download URL must use HTTPS".to_string());
    }
    let safe_name = std::path::Path::new(&filename)
        .file_name()
        .ok_or_else(|| "Invalid model filename".to_string())?
        .to_string_lossy()
        .to_string();
    if !safe_name.to_lowercase().ends_with(".gguf") {
        return Err("Only .gguf model files are permitted".to_string());
    }

    cancel_ctrl.0.store(false, Ordering::Relaxed);

    let models_dir = app_handle
        .path()
        .app_data_dir()
        .map_err(|e| format!("Failed to resolve app data dir: {}", e))?
        .join("models");

    std::fs::create_dir_all(&models_dir)
        .map_err(|e| format!("Failed to create models dir: {}", e))?;

    let dest_path = models_dir.join(&safe_name);
    let tmp_path = models_dir.join(format!("{}.downloading", safe_name));

    let client = reqwest::Client::builder()
        .user_agent("OmniViz-ModelInstaller/0.1")
        .build()
        .map_err(|e| format!("HTTP client error: {}", e))?;

    let mut resp = client
        .get(&download_url)
        .send()
        .await
        .map_err(|e| format!("Failed to connect for in-app model install: {}", e))?;

    if !resp.status().is_success() {
        return Err(format!("Download failed with HTTP status {}", resp.status()));
    }

    let total_bytes = resp.content_length().unwrap_or(0);
    let mut downloaded: u64 = 0;
    let mut file = tokio::fs::File::create(&tmp_path)
        .await
        .map_err(|e| format!("Failed to create temp model file: {}", e))?;

    let mut last_pct: i64 = -1;

    while let Some(chunk) = resp
        .chunk()
        .await
        .map_err(|e| format!("Download stream error: {}", e))?
    {
        if cancel_ctrl.0.load(Ordering::Relaxed) {
            drop(file);
            std::fs::remove_file(&tmp_path).ok();
            return Err("Model download stopped by user.".to_string());
        }

        tokio::io::AsyncWriteExt::write_all(&mut file, &chunk)
            .await
            .map_err(|e| format!("Write error: {}", e))?;
        downloaded += chunk.len() as u64;

        let pct = if total_bytes > 0 {
            ((downloaded as f64 / total_bytes as f64) * 100.0) as i64
        } else {
            0
        };

        if pct != last_pct {
            last_pct = pct;
            let _ = app_handle.emit(
                "model-download-progress",
                serde_json::json!({
                    "filename": safe_name,
                    "downloaded": downloaded,
                    "total": total_bytes,
                    "percent": pct,
                }),
            );
        }
    }

    tokio::io::AsyncWriteExt::flush(&mut file).await.ok();
    drop(file);

    std::fs::rename(&tmp_path, &dest_path)
        .map_err(|e| format!("Failed to finalize installed model: {}", e))?;

    Ok(serde_json::json!({
        "installed": true,
        "filename": safe_name,
        "path": dest_path.to_string_lossy().to_string(),
        "size_bytes": downloaded,
    }))
}

#[tauri::command]
pub async fn ai_start(
    model_filename: Option<String>,
    sidecar: State<'_, SidecarState>,
    cancel_ctrl: State<'_, DownloadControl>,
    app_handle: tauri::AppHandle,
) -> Result<serde_json::Value, String> {
    let app_data = app_handle
        .path()
        .app_data_dir()
        .map_err(|e| format!("Failed to get app data dir: {}", e))?;
    let bin_dir = app_data.join("bin");

    let discovered = discover_all_models(&app_handle);
    let picked = if let Some(ref fname) = model_filename {
        discovered
            .into_iter()
            .find(|m| m.filename.eq_ignore_ascii_case(fname) || m.display_name.eq_ignore_ascii_case(fname))
    } else {
        discovered.into_iter().next()
    };

    let model = picked
        .ok_or_else(|| "No compatible model found. Download a required model from the list below first.".to_string())?;

    let mut mgr = sidecar.lock().await;

    // 1. Offline Ollama native model (zero download / zero internet!)
    if let Some(ref tag) = model.ollama_tag {
        let port = mgr.start_ollama(tag, &model.display_name, None).await?;
        return Ok(serde_json::json!({
            "port": port,
            "model": model.display_name,
        }));
    }

    let model_path = model.path.to_string_lossy().to_string();

    // 2. If llama-server binary is installed, launch on a fresh dedicated TCP port (supports concurrent models)
    if find_llama_server(Some(&bin_dir)).is_some() {
        let port = mgr.start(&model_path, &model.filename, Some(&bin_dir), 4, 2048).await?;
        return Ok(serde_json::json!({
            "port": port,
            "model": model.filename,
        }));
    }

    // 3. If Ollama is installed on the machine, run the .gguf offline via Ollama (no internet needed!)
    if find_ollama().is_some() {
        let alias = format!(
            "omniviz-{}",
            model.filename.trim_end_matches(".gguf").to_lowercase().replace(|c: char| !c.is_alphanumeric(), "-")
        );
        let port = mgr.start_ollama(&alias, &model.filename, Some(&model_path)).await?;
        return Ok(serde_json::json!({
            "port": port,
            "model": model.filename,
        }));
    }

    // 4. First-time llama-server runtime fetch fallback if neither runtime exists
    drop(mgr);
    ensure_llama_runtime_internal(&bin_dir, &cancel_ctrl.0, &app_handle).await?;
    let mut mgr = sidecar.lock().await;
    let port = mgr.start(&model_path, &model.filename, Some(&bin_dir), 4, 2048).await?;

    Ok(serde_json::json!({
        "port": port,
        "model": model.filename,
    }))
}

#[tauri::command]
pub async fn ai_stop(
    model_filename: Option<String>,
    sidecar: State<'_, SidecarState>,
) -> Result<serde_json::Value, String> {
    let mut mgr = sidecar.lock().await;
    mgr.stop_target(model_filename.as_deref()).await?;
    Ok(serde_json::json!({ "stopped": true }))
}

#[tauri::command]
pub async fn delete_installed_model(
    filename: String,
    sidecar: State<'_, SidecarState>,
    app_handle: tauri::AppHandle,
) -> Result<bool, String> {
    let discovered = discover_all_models(&app_handle);
    let target = discovered
        .into_iter()
        .find(|m| m.filename.eq_ignore_ascii_case(&filename) || m.display_name.eq_ignore_ascii_case(&filename));

    let Some(entry) = target else {
        return Ok(false);
    };

    {
        let mut mgr = sidecar.lock().await;
        if mgr.is_running()
            && (mgr.model_path.eq_ignore_ascii_case(&entry.filename)
                || mgr.active_model_name.eq_ignore_ascii_case(entry.ollama_tag.as_deref().unwrap_or("")))
        {
            mgr.stop().await.ok();
        }
    }

    if let Some(tag) = entry.ollama_tag {
        let ollama_bin = find_ollama().ok_or_else(|| "Ollama CLI not found to delete Ollama model.".to_string())?;
        let mut cmd = std::process::Command::new(ollama_bin);
        cmd.args(["rm", &tag]);
        #[cfg(windows)]
        {
            use std::os::windows::process::CommandExt;
            const CREATE_NO_WINDOW: u32 = 0x08000000;
            cmd.creation_flags(CREATE_NO_WINDOW);
        }
        let status = cmd
            .status()
            .map_err(|e| format!("Failed removing Ollama model: {}", e))?;
        return Ok(status.success());
    }

    if entry.path.exists() {
        std::fs::remove_file(&entry.path)
            .map_err(|e| format!("Failed to delete model file: {}", e))?;
        return Ok(true);
    }

    Ok(false)
}

fn extract_pdf_text(bytes: &[u8]) -> String {
    let mut collected = Vec::<String>::new();

    let extract_literals = |slice: &[u8], out: &mut Vec<String>| {
        let mut i = 0;
        let len = slice.len();
        while i < len {
            if slice[i] == b'(' {
                i += 1;
                let mut cur = String::new();
                let mut depth = 1;
                while i < len && depth > 0 {
                    let b = slice[i];
                    if b == b'\\' && i + 1 < len {
                        let nxt = slice[i + 1];
                        match nxt {
                            b'n' => cur.push('\n'),
                            b'r' | b't' => cur.push(' '),
                            b'(' | b')' | b'\\' => cur.push(nxt as char),
                            _ => {}
                        }
                        i += 2;
                    } else if b == b'(' {
                        depth += 1;
                        cur.push('(');
                        i += 1;
                    } else if b == b')' {
                        depth -= 1;
                        if depth > 0 {
                            cur.push(')');
                        }
                        i += 1;
                    } else {
                        if (32..=126).contains(&b) {
                            cur.push(b as char);
                        }
                        i += 1;
                    }
                }
                let t = cur.trim();
                if t.len() >= 2 && t.chars().any(|c| c.is_alphanumeric()) {
                    out.push(t.to_string());
                }
            } else {
                i += 1;
            }
        }
    };

    let mut pos = 0;
    while let Some(s_idx) = bytes[pos..].windows(6).position(|w| w == b"stream") {
        let mut start = pos + s_idx + 6;
        if start < bytes.len() && bytes[start] == b'\r' {
            start += 1;
        }
        if start < bytes.len() && bytes[start] == b'\n' {
            start += 1;
        }
        if let Some(e_idx) = bytes[start..].windows(9).position(|w| w == b"endstream") {
            let stream_slice = &bytes[start..start + e_idx];
            let mut dec = ZlibDecoder::new(stream_slice);
            let mut decompressed = Vec::new();
            if dec.read_to_end(&mut decompressed).is_ok() && !decompressed.is_empty() {
                extract_literals(&decompressed, &mut collected);
            } else {
                extract_literals(stream_slice, &mut collected);
            }
            pos = start + e_idx + 9;
        } else {
            break;
        }
    }

    if collected.is_empty() {
        extract_literals(bytes, &mut collected);
    }

    collected.join(" ")
}

#[tauri::command]
pub async fn extract_document_text(
    file_bytes: Vec<u8>,
    filename: String,
) -> Result<String, String> {
    let lower = filename.to_lowercase();
    let text = if lower.ends_with(".pdf") {
        let extracted = extract_pdf_text(&file_bytes);
        if extracted.trim().len() < 20 {
            return Err("Could not read text from this PDF (may be scanned images). Try a text PDF, .txt, or .md file.".to_string());
        }
        extracted
    } else {
        String::from_utf8_lossy(&file_bytes).to_string()
    };

    let trimmed: String = text.split_whitespace().collect::<Vec<_>>().join(" ");
    if trimmed.is_empty() {
        return Err("Document appears empty.".to_string());
    }

    Ok(trimmed.chars().take(12000).collect())
}
