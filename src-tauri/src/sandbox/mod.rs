//! src-tauri/src/sandbox/mod.rs
//! ────────────────────────────
//! Code execution supervisor module for OmniViz.
//! Runs user code (Python, C/C++, Java) in isolated temp directories
//! with strict OS-level sandboxing via Windows Job Objects.
//! Enforces CPU timeout, memory caps, and stdout limits.
//! Parses [VIZ_FRAME] events from stdout for visualization.

pub mod runner;
pub mod viz_parser;
