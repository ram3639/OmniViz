//! src-tauri/src/commands/progress_commands.rs
//! ───────────────────────────────────────────
//! CRUD commands for the module_progress table:
//!   - get_all_progress(user_id) → Vec<ModuleProgress>
//!   - update_progress(user_id, module_id, fields) → ModuleProgress
//!   - mark_explored(user_id, module_id) → ()
//!   - mark_mastered(user_id, module_id) → ()
//!   - record_drill_attempt(user_id, module_id) → { attempts, passed }
//!
//! All writes update the `updated_at` timestamp automatically.
//! Uses AppDb (sqlx::SqlitePool) for direct Rust-side database access.

use crate::db::AppDb;
use serde::{Deserialize, Serialize};
use tauri::State;

/// Module progress data returned to the frontend.
#[derive(Debug, Serialize, Deserialize, Clone, sqlx::FromRow)]
pub struct ModuleProgress {
    pub id: String,
    pub user_id: String,
    pub subject: String,
    pub module_id: String,
    pub tier: String,
    pub status: String,
    pub sim_checkpoints_done: i32,
    pub drill_attempts: i32,
    pub drill_passed: i32,
    pub quiz_passed: i32,
    pub tested_out: i32,
}

/// Get all module progress rows for a given user.
/// Returns an empty vec if the user has no progress records.
#[tauri::command]
pub async fn get_all_progress(
    user_id: String,
    db: State<'_, AppDb>,
) -> Result<Vec<ModuleProgress>, String> {
    let rows: Vec<ModuleProgress> = sqlx::query_as(
        "SELECT id, user_id, subject, module_id, tier, status, \
         sim_checkpoints_done, drill_attempts, drill_passed, quiz_passed, tested_out \
         FROM module_progress WHERE user_id = ? ORDER BY subject, module_id"
    )
        .bind(&user_id)
        .fetch_all(&db.pool)
        .await
        .map_err(|e| format!("Failed to fetch progress: {}", e))?;

    Ok(rows)
}

/// Update or insert progress for a specific module.
/// Uses INSERT OR REPLACE (upsert) based on the UNIQUE(user_id, module_id) constraint.
#[tauri::command]
pub async fn update_progress(
    user_id: String,
    module_id: String,
    subject: Option<String>,
    tier: Option<String>,
    status: Option<String>,
    sim_checkpoints_done: Option<i32>,
    drill_attempts: Option<i32>,
    drill_passed: Option<i32>,
    quiz_passed: Option<i32>,
    tested_out: Option<i32>,
    db: State<'_, AppDb>,
) -> Result<ModuleProgress, String> {
    let now = chrono::Utc::now().to_rfc3339();

    // Try to fetch existing progress
    let existing: Option<ModuleProgress> = sqlx::query_as(
        "SELECT id, user_id, subject, module_id, tier, status, \
         sim_checkpoints_done, drill_attempts, drill_passed, quiz_passed, tested_out \
         FROM module_progress WHERE user_id = ? AND module_id = ?"
    )
        .bind(&user_id)
        .bind(&module_id)
        .fetch_optional(&db.pool)
        .await
        .map_err(|e| format!("Database error: {}", e))?;

    if let Some(existing) = existing {
        // Update existing row
        let new_status = status.unwrap_or(existing.status);
        let new_sim = sim_checkpoints_done.unwrap_or(existing.sim_checkpoints_done);
        let new_drill_attempts = drill_attempts.unwrap_or(existing.drill_attempts);
        let new_drill_passed = drill_passed.unwrap_or(existing.drill_passed);
        let new_quiz_passed = quiz_passed.unwrap_or(existing.quiz_passed);
        let new_tested_out = tested_out.unwrap_or(existing.tested_out);

        sqlx::query(
            "UPDATE module_progress SET status = ?, sim_checkpoints_done = ?, \
             drill_attempts = ?, drill_passed = ?, quiz_passed = ?, tested_out = ?, \
             updated_at = ? WHERE id = ?"
        )
            .bind(&new_status)
            .bind(new_sim)
            .bind(new_drill_attempts)
            .bind(new_drill_passed)
            .bind(new_quiz_passed)
            .bind(new_tested_out)
            .bind(&now)
            .bind(&existing.id)
            .execute(&db.pool)
            .await
            .map_err(|e| format!("Failed to update progress: {}", e))?;

        Ok(ModuleProgress {
            id: existing.id,
            user_id,
            subject: existing.subject,
            module_id,
            tier: existing.tier,
            status: new_status,
            sim_checkpoints_done: new_sim,
            drill_attempts: new_drill_attempts,
            drill_passed: new_drill_passed,
            quiz_passed: new_quiz_passed,
            tested_out: new_tested_out,
        })
    } else {
        // Insert new row
        let id = uuid::Uuid::new_v4().to_string();
        let subj = subject.unwrap_or_else(|| "DSA".to_string());
        let t = tier.unwrap_or_else(|| "basic".to_string());
        let s = status.unwrap_or_else(|| "not_started".to_string());

        sqlx::query(
            "INSERT INTO module_progress \
             (id, user_id, subject, module_id, tier, status, sim_checkpoints_done, \
              drill_attempts, drill_passed, quiz_passed, tested_out, updated_at) \
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
        )
            .bind(&id)
            .bind(&user_id)
            .bind(&subj)
            .bind(&module_id)
            .bind(&t)
            .bind(&s)
            .bind(sim_checkpoints_done.unwrap_or(0))
            .bind(drill_attempts.unwrap_or(0))
            .bind(drill_passed.unwrap_or(0))
            .bind(quiz_passed.unwrap_or(0))
            .bind(tested_out.unwrap_or(0))
            .bind(&now)
            .execute(&db.pool)
            .await
            .map_err(|e| format!("Failed to insert progress: {}", e))?;

        Ok(ModuleProgress {
            id,
            user_id,
            subject: subj,
            module_id,
            tier: t,
            status: s,
            sim_checkpoints_done: sim_checkpoints_done.unwrap_or(0),
            drill_attempts: drill_attempts.unwrap_or(0),
            drill_passed: drill_passed.unwrap_or(0),
            quiz_passed: quiz_passed.unwrap_or(0),
            tested_out: tested_out.unwrap_or(0),
        })
    }
}

/// Mark a module as "explored" (25% — animation watched).
/// Creates a progress row if none exists; only upgrades from "not_started".
#[tauri::command]
pub async fn mark_explored(
    user_id: String,
    module_id: String,
    subject: Option<String>,
    tier: Option<String>,
    db: State<'_, AppDb>,
) -> Result<(), String> {
    let now = chrono::Utc::now().to_rfc3339();

    // Check current status — don't downgrade from mastered
    let existing: Option<(String,)> = sqlx::query_as(
        "SELECT status FROM module_progress WHERE user_id = ? AND module_id = ?"
    )
        .bind(&user_id)
        .bind(&module_id)
        .fetch_optional(&db.pool)
        .await
        .map_err(|e| format!("Database error: {}", e))?;

    if let Some((current_status,)) = existing {
        if current_status == "mastered" {
            // Don't downgrade from mastered to explored
            return Ok(());
        }
        // Update to explored
        sqlx::query(
            "UPDATE module_progress SET status = 'explored', updated_at = ? \
             WHERE user_id = ? AND module_id = ?"
        )
            .bind(&now)
            .bind(&user_id)
            .bind(&module_id)
            .execute(&db.pool)
            .await
            .map_err(|e| format!("Failed to mark explored: {}", e))?;
    } else {
        // Insert new row as explored
        let id = uuid::Uuid::new_v4().to_string();
        let subj = subject.unwrap_or_else(|| "DSA".to_string());
        let t = tier.unwrap_or_else(|| "basic".to_string());

        sqlx::query(
            "INSERT INTO module_progress \
             (id, user_id, subject, module_id, tier, status, sim_checkpoints_done, \
              drill_attempts, drill_passed, quiz_passed, tested_out, updated_at) \
             VALUES (?, ?, ?, ?, ?, 'explored', 0, 0, 0, 0, 0, ?)"
        )
            .bind(&id)
            .bind(&user_id)
            .bind(&subj)
            .bind(&module_id)
            .bind(&t)
            .bind(&now)
            .execute(&db.pool)
            .await
            .map_err(|e| format!("Failed to insert explored: {}", e))?;
    }

    Ok(())
}

/// Mark a module as "mastered" (100% — all checks passed).
/// Creates a progress row if none exists.
#[tauri::command]
pub async fn mark_mastered(
    user_id: String,
    module_id: String,
    subject: Option<String>,
    tier: Option<String>,
    db: State<'_, AppDb>,
) -> Result<(), String> {
    let now = chrono::Utc::now().to_rfc3339();

    let existing: Option<(String,)> = sqlx::query_as(
        "SELECT id FROM module_progress WHERE user_id = ? AND module_id = ?"
    )
        .bind(&user_id)
        .bind(&module_id)
        .fetch_optional(&db.pool)
        .await
        .map_err(|e| format!("Database error: {}", e))?;

    if existing.is_some() {
        sqlx::query(
            "UPDATE module_progress SET status = 'mastered', updated_at = ? \
             WHERE user_id = ? AND module_id = ?"
        )
            .bind(&now)
            .bind(&user_id)
            .bind(&module_id)
            .execute(&db.pool)
            .await
            .map_err(|e| format!("Failed to mark mastered: {}", e))?;
    } else {
        let id = uuid::Uuid::new_v4().to_string();
        let subj = subject.unwrap_or_else(|| "DSA".to_string());
        let t = tier.unwrap_or_else(|| "basic".to_string());

        sqlx::query(
            "INSERT INTO module_progress \
             (id, user_id, subject, module_id, tier, status, sim_checkpoints_done, \
              drill_attempts, drill_passed, quiz_passed, tested_out, updated_at) \
             VALUES (?, ?, ?, ?, ?, 'mastered', 0, 0, 1, 1, 0, ?)"
        )
            .bind(&id)
            .bind(&user_id)
            .bind(&subj)
            .bind(&module_id)
            .bind(&t)
            .bind(&now)
            .execute(&db.pool)
            .await
            .map_err(|e| format!("Failed to insert mastered: {}", e))?;
    }

    Ok(())
}

/// Record a drill attempt for a module. Increments drill_attempts;
/// returns the updated counts.
#[tauri::command]
pub async fn record_drill_attempt(
    user_id: String,
    module_id: String,
    passed: Option<bool>,
    subject: Option<String>,
    tier: Option<String>,
    db: State<'_, AppDb>,
) -> Result<serde_json::Value, String> {
    let now = chrono::Utc::now().to_rfc3339();

    let existing: Option<ModuleProgress> = sqlx::query_as(
        "SELECT id, user_id, subject, module_id, tier, status, \
         sim_checkpoints_done, drill_attempts, drill_passed, quiz_passed, tested_out \
         FROM module_progress WHERE user_id = ? AND module_id = ?"
    )
        .bind(&user_id)
        .bind(&module_id)
        .fetch_optional(&db.pool)
        .await
        .map_err(|e| format!("Database error: {}", e))?;

    let (attempts, drill_passed);

    if let Some(existing) = existing {
        attempts = existing.drill_attempts + 1;
        drill_passed = if passed.unwrap_or(false) { 1 } else { existing.drill_passed };

        sqlx::query(
            "UPDATE module_progress SET drill_attempts = ?, drill_passed = ?, updated_at = ? \
             WHERE id = ?"
        )
            .bind(attempts)
            .bind(drill_passed)
            .bind(&now)
            .bind(&existing.id)
            .execute(&db.pool)
            .await
            .map_err(|e| format!("Failed to record attempt: {}", e))?;
    } else {
        // Create new progress row for this drill attempt
        let id = uuid::Uuid::new_v4().to_string();
        attempts = 1;
        drill_passed = if passed.unwrap_or(false) { 1 } else { 0 };
        let subj = subject.unwrap_or_else(|| "DSA".to_string());
        let t = tier.unwrap_or_else(|| "basic".to_string());

        sqlx::query(
            "INSERT INTO module_progress \
             (id, user_id, subject, module_id, tier, status, sim_checkpoints_done, \
              drill_attempts, drill_passed, quiz_passed, tested_out, updated_at) \
             VALUES (?, ?, ?, ?, ?, 'not_started', 0, ?, ?, 0, 0, ?)"
        )
            .bind(&id)
            .bind(&user_id)
            .bind(&subj)
            .bind(&module_id)
            .bind(&t)
            .bind(attempts)
            .bind(drill_passed)
            .bind(&now)
            .execute(&db.pool)
            .await
            .map_err(|e| format!("Failed to insert drill attempt: {}", e))?;
    }

    Ok(serde_json::json!({
        "attempts": attempts,
        "passed": drill_passed
    }))
}
