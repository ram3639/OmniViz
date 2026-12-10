//! src-tauri/src/db/seed.rs
//! ────────────────────────
//! First-launch data seeder for OmniViz.
//! Creates the immutable admin account and demo employee/student accounts
//! with Student/Employee IDs (`reg_no`), partial progress, and default config.

use crate::auth::argon2_hash::hash_password;

/// Seed account definition.
pub struct SeedAccount {
    pub id: &'static str,
    pub reg_no: &'static str,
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
            reg_no: "ADMIN-001",
            email: "admin@omniviz.local",
            full_name: "OmniViz Admin",
            role: "admin",
            password: "admin123",
            is_immutable: true,
            is_demo: false,
        },
        SeedAccount {
            id: "00000000-0000-0000-0000-000000000002",
            reg_no: "EMP-DEMO",
            email: "faculty.demo@omniviz.local",
            full_name: "Demo Employee",
            role: "faculty",
            password: "faculty123",
            is_immutable: false,
            is_demo: true,
        },
        SeedAccount {
            id: "00000000-0000-0000-0000-000000000003",
            reg_no: "STU-DEMO",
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
        ("low_spec_mode", "false"),
        ("max_cpu_sec", "3"),
        ("max_memory_mb", "256"),
        ("max_viz_frames", "5000"),
        ("max_stdout_bytes", "2097152"),
        ("cloud_fallback_enabled", "false"),
        ("llama_idle_timeout_sec", "300"),
        ("llama_ctx_size", "4096"),
        ("llama_threads", "auto"),
        ("update_feed_url", "https://api.github.com/repos/ram/OmniViz/releases/latest"),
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
            "INSERT OR IGNORE INTO users (id, reg_no, full_name, email, password_hash, role, is_immutable, is_demo, is_active, created_at) \
             VALUES ('{}', '{}', '{}', '{}', '{}', '{}', {}, {}, 1, '{}')",
            account.id, account.reg_no, account.full_name, account.email, hash,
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
