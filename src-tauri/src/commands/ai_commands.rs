//! src-tauri/src/commands/ai_commands.rs
//! ─────────────────────────────────────
//! Tauri IPC commands for the local AI engine:
//!   - ai_chat(messages, system_prompt, temperature) → streamed text
//!   - ai_generate_quiz(chunks, num_questions, covered_concepts) → JSON quiz
//!   - ai_inject_viz(source_code, language) → instrumented source code
//!   - ai_tutor_hint(module_id, error_context, attempt_num) → hint text
//!   - ai_prove_it(module_id) → { coding_task, questions }
//!   - ai_status() → { model_loaded, model_name, port, ram_usage_mb }
//!   - ai_start() → { port }
//!   - ai_stop() → { stopped }

#[tauri::command]
pub async fn ai_chat(messages: Vec<serde_json::Value>, system_prompt: Option<String>, temperature: Option<f32>) -> Result<String, String> {
    Err("Not implemented yet".to_string())
}

#[tauri::command]
pub async fn ai_generate_quiz(chunks: Vec<String>, num_questions: i32, covered_concepts: Vec<String>) -> Result<serde_json::Value, String> {
    Err("Not implemented yet".to_string())
}

#[tauri::command]
pub async fn ai_inject_viz(source_code: String, language: String) -> Result<String, String> {
    Err("Not implemented yet".to_string())
}

#[tauri::command]
pub async fn ai_tutor_hint(module_id: String, error_context: String, attempt_num: i32) -> Result<String, String> {
    Err("Not implemented yet".to_string())
}

#[tauri::command]
pub async fn ai_prove_it(module_id: String) -> Result<serde_json::Value, String> {
    Err("Not implemented yet".to_string())
}

#[tauri::command]
pub async fn ai_status() -> Result<serde_json::Value, String> {
    Err("Not implemented yet".to_string())
}

#[tauri::command]
pub async fn ai_start() -> Result<serde_json::Value, String> {
    Err("Not implemented yet".to_string())
}

#[tauri::command]
pub async fn ai_stop() -> Result<serde_json::Value, String> {
    Err("Not implemented yet".to_string())
}
