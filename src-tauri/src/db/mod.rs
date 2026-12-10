//! src-tauri/src/db/mod.rs
//! ───────────────────────
//! SQLite database module for OmniViz.
//! Provides `AppDb` — a shared `sqlx::SqlitePool` wrapper managed as Tauri state.
//! On startup, `init_db()` creates/opens the database, runs schema migrations,
//! and seeds demo accounts + default configuration values on first launch.
//! Uses WAL journal mode for concurrent read performance.
//! All tables use UUID primary keys and ISO-8601 timestamps for future sync.

pub mod migrations;
pub mod seed;

use sqlx::sqlite::{SqliteConnectOptions, SqliteJournalMode, SqlitePoolOptions};
use sqlx::SqlitePool;
use std::path::PathBuf;

/// Shared application database handle, managed as Tauri state.
/// All command modules access this via `State<'_, AppDb>`.
pub struct AppDb {
    pub pool: SqlitePool,
}

/// Initialize the SQLite database: create file, run migrations, seed data.
/// Returns an `AppDb` ready to be injected into Tauri managed state.
pub async fn init_db(app_data_dir: PathBuf) -> Result<AppDb, String> {
    // Ensure the app data directory exists
    std::fs::create_dir_all(&app_data_dir)
        .map_err(|e| format!("Failed to create app data dir: {}", e))?;

    let db_path = app_data_dir.join("omniviz.db");

    println!("[OmniViz] Database path: {}", db_path.display());

    // Connect directly via filename (avoids Windows backslash URL issues)
    // with WAL journal mode and foreign keys enabled.
    let options = SqliteConnectOptions::new()
        .filename(&db_path)
        .journal_mode(SqliteJournalMode::Wal)
        .foreign_keys(true)
        .create_if_missing(true);

    let pool = SqlitePoolOptions::new()
        .max_connections(5)
        .connect_with(options)
        .await
        .map_err(|e| format!("Failed to connect to database: {}", e))?;

    // Run schema migrations
    run_migrations(&pool).await?;

    // Seed demo accounts and default config (idempotent — only if users table is empty)
    run_seed(&pool).await?;

    println!("[OmniViz] Database initialized successfully");

    Ok(AppDb { pool })
}

/// Strip `-- ...` SQL comment lines from a `;`-terminated chunk and return the executable SQL.
fn clean_sql_statement(raw: &str) -> String {
    raw.lines()
        .filter(|line| !line.trim_start().starts_with("--"))
        .collect::<Vec<_>>()
        .join("\n")
        .trim()
        .to_string()
}

/// Execute the schema migration SQL against the pool.
async fn run_migrations(pool: &SqlitePool) -> Result<(), String> {
    let migration_sql = migrations::get_migration_sql();

    // Split by semicolons and execute each non-empty statement individually
    // (sqlx doesn't support multi-statement execute). Strip `--` comment lines
    // so leading block/section comments don't hide the SQL statement that follows.
    for statement in migration_sql.split(';') {
        let trimmed = clean_sql_statement(statement);
        if trimmed.is_empty() {
            continue;
        }

        sqlx::query(&trimmed)
            .execute(pool)
            .await
            .map_err(|e| format!("Migration failed: {} — SQL: {}", e, trimmed))?;
    }

    // Record migration version if not already present
    sqlx::query("INSERT OR IGNORE INTO schema_version (version, applied_at) VALUES (1, ?)")
        .bind(chrono::Utc::now().to_rfc3339())
        .execute(pool)
        .await
        .map_err(|e| format!("Failed to record migration version: {}", e))?;

    // Ensure quiz_scores exists for existing user databases upgraded from earlier schema
    sqlx::query(
        "CREATE TABLE IF NOT EXISTS quiz_scores (
            id TEXT PRIMARY KEY,
            user_id TEXT NOT NULL REFERENCES users(id),
            source_type TEXT NOT NULL,
            topic TEXT NOT NULL,
            difficulty TEXT NOT NULL DEFAULT 'intermediate',
            score INTEGER NOT NULL,
            total INTEGER NOT NULL,
            created_at TEXT NOT NULL
        )"
    )
        .execute(pool)
        .await
        .map_err(|e| format!("Failed to ensure quiz_scores table: {}", e))?;

    Ok(())
}

/// Seed demo accounts and default config if the users table is empty.
async fn run_seed(pool: &SqlitePool) -> Result<(), String> {
    // Ensure demo accounts created by earlier versions also have their Student/Employee IDs backfilled
    for account in seed::get_seed_accounts() {
        sqlx::query("UPDATE users SET reg_no = ? WHERE id = ? AND (reg_no IS NULL OR reg_no = '')")
            .bind(account.reg_no)
            .bind(account.id)
            .execute(pool)
            .await
            .map_err(|e| format!("Failed to backfill demo ID: {}", e))?;
    }

    // Ensure a valid 24-hour rotating employee registration key exists
    crate::commands::auth_commands::get_or_rotate_employee_key(pool, false).await?;

    // Check if users table already has rows (idempotency guard)
    let count: (i64,) = sqlx::query_as("SELECT COUNT(*) FROM users")
        .fetch_one(pool)
        .await
        .map_err(|e| format!("Failed to check users count: {}", e))?;

    if count.0 > 0 {
        println!("[OmniViz] Database already seeded ({} users), skipping.", count.0);
        return Ok(());
    }

    println!("[OmniViz] Seeding demo accounts and default config...");

    let statements = seed::generate_seed_sql()?;
    for sql in &statements {
        sqlx::query(sql)
            .execute(pool)
            .await
            .map_err(|e| format!("Seed failed: {} — SQL: {}", e, sql))?;
    }

    // Seed partial progress for demo student (2 DSA modules explored/mastered)
    let now = chrono::Utc::now().to_rfc3339();
    let student_id = "00000000-0000-0000-0000-000000000003";

    sqlx::query(
        "INSERT OR IGNORE INTO module_progress \
         (id, user_id, subject, module_id, tier, status, sim_checkpoints_done, \
          drill_attempts, drill_passed, quiz_passed, tested_out, updated_at) \
         VALUES (?, ?, 'DSA', 'dsa-arrays', 'basic', 'mastered', 3, 2, 1, 1, 0, ?)"
    )
        .bind(uuid::Uuid::new_v4().to_string())
        .bind(student_id)
        .bind(&now)
        .execute(pool)
        .await
        .map_err(|e| format!("Failed to seed progress: {}", e))?;

    sqlx::query(
        "INSERT OR IGNORE INTO module_progress \
         (id, user_id, subject, module_id, tier, status, sim_checkpoints_done, \
          drill_attempts, drill_passed, quiz_passed, tested_out, updated_at) \
         VALUES (?, ?, 'DSA', 'dsa-linked-list', 'basic', 'explored', 1, 1, 0, 0, 0, ?)"
    )
        .bind(uuid::Uuid::new_v4().to_string())
        .bind(student_id)
        .bind(&now)
        .execute(pool)
        .await
        .map_err(|e| format!("Failed to seed progress: {}", e))?;

    println!("[OmniViz] Seeded 3 accounts + {} config values + 2 progress rows.",
             seed::get_default_config().len());

    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::auth::argon2_hash::verify_password;

    #[tokio::test]
    async fn test_init_db_creates_tables_and_seeds_demo_accounts() {
        let temp_dir = std::env::temp_dir().join(format!(
            "omniviz_db_test_{}",
            uuid::Uuid::new_v4()
        ));

        let app_db = init_db(temp_dir.clone())
            .await
            .expect("init_db should create tables and seed demo accounts");

        // Verify schema_version and all 7 tables exist
        let tables: Vec<(String,)> = sqlx::query_as(
            "SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name"
        )
            .fetch_all(&app_db.pool)
            .await
            .expect("query tables");

        let table_names: Vec<&str> = tables.iter().map(|t| t.0.as_str()).collect();
        for expected in [
            "app_config",
            "custom_algorithms",
            "module_progress",
            "quiz_sessions",
            "schema_version",
            "user_notes",
            "users",
        ] {
            assert!(
                table_names.contains(&expected),
                "missing table {} in {:?}",
                expected,
                table_names
            );
        }

        // Verify all 3 demo accounts exist and their passwords verify
        for (email, password) in [
            ("admin@omniviz.local", "admin123"),
            ("faculty.demo@omniviz.local", "faculty123"),
            ("student.demo@omniviz.local", "student123"),
        ] {
            let row: (String,) = sqlx::query_as("SELECT password_hash FROM users WHERE email = ?")
                .bind(email)
                .fetch_one(&app_db.pool)
                .await
                .unwrap_or_else(|e| panic!("demo user {} missing: {}", email, e));
            assert!(
                verify_password(password, &row.0),
                "demo password verification failed for {}",
                email
            );
        }

        // Verify idempotency: running init_db again succeeds without duplicating users
        drop(app_db);
        let app_db_second = init_db(temp_dir.clone())
            .await
            .expect("second init_db call should be idempotent");
        let count: (i64,) = sqlx::query_as("SELECT COUNT(*) FROM users")
            .fetch_one(&app_db_second.pool)
            .await
            .expect("count users");
        assert_eq!(count.0, 3);

        drop(app_db_second);
        let _ = std::fs::remove_dir_all(&temp_dir);
    }
}
