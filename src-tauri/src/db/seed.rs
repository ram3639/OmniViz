//! src-tauri/src/db/seed.rs
//! ────────────────────────
//! First-launch data seeder for OmniViz.
//! Creates the immutable admin account, demo faculty and student accounts
//! (student gets partial progress data for evaluator testing), and populates
//! the app_config table with default key-value pairs.
//!
//! Seed data:
//!   - admin@omniviz.local   (admin, immutable, password: "admin123")
//!   - faculty.demo@omniviz.local (faculty, demo, password: "faculty123")
//!   - student.demo@omniviz.local (student, demo, password: "student123",
//!     with partial progress on 2 DSA modules)
//!
//! Idempotency: Only runs when the users table has zero rows.

use crate::auth::argon2_hash::hash_password;

/// Seed account definition.
pub struct SeedAccount {
    pub id: &'static str,
    pub email: &'static str,
    pub full_name: &'static str,
    pub role: &'static str,
    pub password: &'static str,
    pub is_immutable: bool,
    pub is_demo: bool,
}

/// Returns the list of accounts to seed on first launch.
pub fn get_seed_accounts() -> Vec<SeedAccount> {
    vec![
        SeedAccount {
            id: "00000000-0000-0000-0000-000000000001",
            email: "admin@omniviz.local",
            full_name: "OmniViz Admin",
            role: "admin",
            password: "admin123",
            is_immutable: true,
            is_demo: false,
        },
        SeedAccount {
            id: "00000000-0000-0000-0000-000000000002",
            email: "faculty.demo@omniviz.local",
            full_name: "Demo Faculty",
            role: "faculty",
            password: "faculty123",
            is_immutable: false,
            is_demo: true,
        },
        SeedAccount {
            id: "00000000-0000-0000-0000-000000000003",
            email: "student.demo@omniviz.local",
            full_name: "Demo Student",
            role: "student",
            password: "student123",
            is_immutable: false,
            is_demo: true,
        },
    ]
}

/// Default app_config key-value pairs.
pub fn get_default_config() -> Vec<(&'static str, &'static str)> {
    vec![
        ("faculty_reg_code", "OMNIVIZ-FACULTY-2026"),
        ("low_spec_mode", "false"),
        ("max_cpu_sec", "3"),
        ("max_memory_mb", "256"),
        ("max_viz_frames", "5000"),
        ("max_stdout_bytes", "2097152"),
        ("cloud_fallback_enabled", "false"),
        ("llama_idle_timeout_sec", "300"),
        ("llama_ctx_size", "4096"),
        ("llama_threads", "auto"),
    ]
}

/// Generate the seed SQL. Called during setup after migrations.
pub fn generate_seed_sql() -> Result<Vec<String>, String> {
    let accounts = get_seed_accounts();
    let config = get_default_config();
    let now = chrono::Utc::now().to_rfc3339();
    let mut statements = Vec::new();

    for account in &accounts {
        let hash = hash_password(account.password)?;
        statements.push(format!(
            "INSERT OR IGNORE INTO users (id, full_name, email, password_hash, role, is_immutable, is_demo, is_active, created_at) \
             VALUES ('{}', '{}', '{}', '{}', '{}', {}, {}, 1, '{}')",
            account.id, account.full_name, account.email, hash,
            account.role,
            if account.is_immutable { 1 } else { 0 },
            if account.is_demo { 1 } else { 0 },
            now
        ));
    }

    for (key, value) in &config {
        statements.push(format!(
            "INSERT OR IGNORE INTO app_config (key, value, updated_at) VALUES ('{}', '{}', '{}')",
            key, value, now
        ));
    }

    Ok(statements)
}
