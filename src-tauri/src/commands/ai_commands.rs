//! src-tauri/src/commands/ai_commands.rs
//! ─────────────────────────────────────
//! Tauri IPC commands for the local AI engine:
//!   - ai_chat(messages[], system_prompt, temperature) → response text
//!   - ai_generate_quiz(chunks[], num_questions, covered_concepts[]) → JSON quiz
//!   - ai_inject_viz(source_code, language) → instrumented source code
//!   - ai_tutor_hint(module_id, error_context, attempt_num) → hint text
//!   - ai_prove_it(module_id) → { coding_task, questions[] }
//!   - ai_status() → { model_loaded, model_name, port }
//!   - ai_start() → { port }
//!   - ai_stop() → { stopped }
//!
//! All AI commands auto-check sidecar status and return helpful errors
//! if the model isn't loaded yet.

use crate::ai::sidecar::SidecarState;
use crate::ai::client::{AiClient, ChatMessage};
use tauri::{Manager, State};

/// Helper: get an AiClient from the sidecar, or return an error.
async fn get_client(sidecar: &State<'_, SidecarState>) -> Result<AiClient, String> {
    let mgr = sidecar.lock().await;
    if !mgr.is_running() {
        return Err("AI model not loaded. Go to Model Hub and click 'Start Model'.".to_string());
    }
    Ok(AiClient::new(mgr.port()))
}

#[tauri::command]
pub async fn ai_chat(
    messages: Vec<serde_json::Value>,
    system_prompt: Option<String>,
    temperature: Option<f32>,
    sidecar: State<'_, SidecarState>,
) -> Result<String, String> {
    let client = get_client(&sidecar).await?;

    // Convert serde_json::Value messages to ChatMessage
    let chat_messages: Vec<ChatMessage> = messages.iter().map(|m| {
        ChatMessage {
            role: m.get("role").and_then(|v| v.as_str()).unwrap_or("user").to_string(),
            content: m.get("content").and_then(|v| v.as_str()).unwrap_or("").to_string(),
        }
    }).collect();

    client.chat(
        chat_messages,
        system_prompt.as_deref(),
        temperature.unwrap_or(0.7),
        1024,
    ).await
}

#[tauri::command]
pub async fn ai_generate_quiz(
    chunks: Vec<String>,
    num_questions: i32,
    covered_concepts: Vec<String>,
    sidecar: State<'_, SidecarState>,
) -> Result<serde_json::Value, String> {
    let client = get_client(&sidecar).await?;
    client.generate_quiz(chunks, num_questions, covered_concepts).await
}

#[tauri::command]
pub async fn ai_inject_viz(
    source_code: String,
    language: String,
    sidecar: State<'_, SidecarState>,
) -> Result<String, String> {
    let client = get_client(&sidecar).await?;
    client.inject_viz(&source_code, &language).await
}

#[tauri::command]
pub async fn ai_tutor_hint(
    module_id: String,
    error_context: String,
    attempt_num: i32,
    sidecar: State<'_, SidecarState>,
) -> Result<String, String> {
    let client = get_client(&sidecar).await?;
    client.generate_hint(&module_id, &error_context, attempt_num).await
}

#[tauri::command]
pub async fn ai_prove_it(
    module_id: String,
    sidecar: State<'_, SidecarState>,
) -> Result<serde_json::Value, String> {
    let client = get_client(&sidecar).await?;
    client.prove_it(&module_id).await
}

#[tauri::command]
pub async fn ai_status(
    sidecar: State<'_, SidecarState>,
) -> Result<serde_json::Value, String> {
    let mgr = sidecar.lock().await;
    Ok(serde_json::json!({
        "model_loaded": mgr.is_running(),
        "port": if mgr.is_running() { Some(mgr.port()) } else { None },
        "model_name": if mgr.model_path.is_empty() {
            "None".to_string()
        } else {
            std::path::Path::new(&mgr.model_path)
                .file_name()
                .map(|n| n.to_string_lossy().to_string())
                .unwrap_or_else(|| mgr.model_path.clone())
        },
        "ctx_size": mgr.ctx_size,
        "threads": mgr.threads,
    }))
}

#[tauri::command]
pub async fn ai_start(
    sidecar: State<'_, SidecarState>,
    app_handle: tauri::AppHandle,
) -> Result<serde_json::Value, String> {
    let models_dir = app_handle
        .path()
        .app_data_dir()
        .map_err(|e| format!("Failed to get app data dir: {}", e))?
        .join("models");

    // Look for any .gguf file in the models directory
    let model_path = if models_dir.exists() {
        std::fs::read_dir(&models_dir)
            .map_err(|e| format!("Failed to read models dir: {}", e))?
            .filter_map(|e| e.ok())
            .find(|e| e.path().extension().is_some_and(|ext| ext == "gguf"))
            .map(|e| e.path().to_string_lossy().to_string())
    } else {
        None
    };

    let model_path = model_path.ok_or_else(|| {
        format!(
            "No .gguf model found. Place a model file in: {}",
            models_dir.display()
        )
    })?;

    let mut mgr = sidecar.lock().await;
    let port = mgr.start(&model_path, 8, 4096).await?;

    Ok(serde_json::json!({
        "port": port,
        "model": model_path,
    }))
}

#[tauri::command]
pub async fn ai_stop(
    sidecar: State<'_, SidecarState>,
) -> Result<serde_json::Value, String> {
    let mut mgr = sidecar.lock().await;
    mgr.stop().await?;
    Ok(serde_json::json!({ "stopped": true }))
}
