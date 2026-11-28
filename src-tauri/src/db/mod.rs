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

use sqlx::sqlite::{SqliteConnectOptions, SqlitePoolOptions};
use sqlx::SqlitePool;
use std::path::PathBuf;
use std::str::FromStr;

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
    let db_url = format!("sqlite:{}?mode=rwc", db_path.to_string_lossy());

    println!("[OmniViz] Database path: {}", db_path.display());

    // Connect with WAL journal mode and foreign keys enabled
    let options = SqliteConnectOptions::from_str(&db_url)
        .map_err(|e| format!("Invalid DB URL: {}", e))?
        .journal_mode(sqlx::sqlite::SqliteJournalMode::Wal)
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

/// Execute the schema migration SQL against the pool.
async fn run_migrations(pool: &SqlitePool) -> Result<(), String> {
    let migration_sql = migrations::get_migration_sql();

    // Split by semicolons and execute each statement individually
    // (sqlx doesn't support multi-statement execute)
    for statement in migration_sql.split(';') {
        let trimmed = statement.trim();
        if trimmed.is_empty() || trimmed.starts_with("--") || trimmed.starts_with("PRAGMA") {
            // Execute PRAGMAs separately
            if trimmed.starts_with("PRAGMA") {
                sqlx::query(trimmed)
                    .execute(pool)
                    .await
                    .map_err(|e| format!("Migration PRAGMA failed: {} — SQL: {}", e, trimmed))?;
            }
            continue;
        }

        sqlx::query(trimmed)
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

    Ok(())
}

/// Seed demo accounts and default config if the users table is empty.
async fn run_seed(pool: &SqlitePool) -> Result<(), String> {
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
