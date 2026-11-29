//! src-tauri/src/ai/mod.rs
//! ───────────────────────
//! Local AI engine module for OmniViz.
//! Manages the llama-server (llama.cpp) sidecar process lifecycle and
//! provides an OpenAI-compatible HTTP client for inference.
//! Handles lazy loading (boot on first request), idle shutdown,
//! KV-cache quantization, and optional Cloud API fallback.
//! Only one .gguf model is ever loaded into RAM at a time.

pub mod sidecar;
pub mod client;

pub use sidecar::{SidecarState, new_state};
