//! src-tauri/src/ai/sidecar.rs
//! ───────────────────────────
//! Manages the llama-server (llama.cpp) sidecar process lifecycle.
//!
//! Lifecycle:
//!   1. On first AI request, detect a free TCP port on 127.0.0.1
//!   2. Spawn llama-server.exe with model path, context size, thread count
//!   3. Health-check GET /health in a retry loop until ready
//!   4. Start 5-minute idle timer (reset on each request)
//!   5. On idle timeout: gracefully terminate, free ~3GB RAM
//!   6. On app shutdown: kill entire process tree
//!
//! Launch flags for 16GB RAM / no GPU / Intel 12th Gen:
//!   --model <path.gguf> --port <free> --ctx-size 4096
//!   --threads <physical_cores - 2> -ctk q8_0 -ctv q8_0
//!
//! Only one .gguf model loaded at a time (single active model rule).

// TODO: Implement sidecar lifecycle manager
