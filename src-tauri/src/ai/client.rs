//! src-tauri/src/ai/client.rs
//! ──────────────────────────
//! HTTP client for the local llama-server OpenAI-compatible API at
//! http://127.0.0.1:{port}/v1/chat/completions.
//!
//! Supports:
//!   - Non-streaming: POST with JSON body → full response
//!   - Streaming: POST with stream:true → SSE token-by-token
//!   - Constrained JSON output via response_format.json_schema
//!   - System prompts, temperature, max_tokens configuration
//!   - Fallback to Cloud API (Groq/Gemini) when cloud_fallback_enabled=true
//!
//! Resets the sidecar idle timer on every successful request.

// TODO: Implement OpenAI-compatible HTTP client
