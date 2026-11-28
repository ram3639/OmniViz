// Prevents additional console window on Windows in release, DO NOT REMOVE!!
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

//! src-tauri/src/main.rs
//! ─────────────────────
//! OmniViz desktop application entry point.
//! Delegates to the library crate's `run()` function which initializes
//! the Tauri application builder with all plugins and command handlers.

fn main() {
    omniviz_lib::run()
}
