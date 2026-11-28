//! src-tauri/src/auth/argon2_hash.rs
//! ──────────────────────────────────
//! Argon2id password hashing and verification using the `argon2` crate.
//! Passwords are never stored in plaintext — only Argon2id hashes with
//! random salts are persisted to the SQLite `users` table.
//!
//! Functions:
//!   - `hash_password(password)` → Argon2id hash string
//!   - `verify_password(password, hash)` → bool

use argon2::{
    password_hash::{rand_core::OsRng, SaltString, PasswordHasher, PasswordVerifier},
    Argon2, PasswordHash,
};

/// Hash a plaintext password using Argon2id with a random salt.
/// Returns the PHC-formatted hash string for storage in SQLite.
pub fn hash_password(password: &str) -> Result<String, String> {
    let salt = SaltString::generate(&mut OsRng);
    let argon2 = Argon2::default();
    argon2
        .hash_password(password.as_bytes(), &salt)
        .map(|h| h.to_string())
        .map_err(|e| format!("Failed to hash password: {}", e))
}

/// Verify a plaintext password against a stored Argon2id hash.
/// Returns true if the password matches, false otherwise.
pub fn verify_password(password: &str, hash: &str) -> bool {
    match PasswordHash::new(hash) {
        Ok(parsed) => Argon2::default()
            .verify_password(password.as_bytes(), &parsed)
            .is_ok(),
        Err(_) => false,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_hash_and_verify() {
        let password = "test_password_123";
        let hash = hash_password(password).expect("hashing should succeed");

        assert!(verify_password(password, &hash));
        assert!(!verify_password("wrong_password", &hash));
    }

    #[test]
    fn test_different_salts() {
        let password = "same_password";
        let hash1 = hash_password(password).expect("hash1");
        let hash2 = hash_password(password).expect("hash2");

        // Same password should produce different hashes (different salts)
        assert_ne!(hash1, hash2);
        // But both should verify
        assert!(verify_password(password, &hash1));
        assert!(verify_password(password, &hash2));
    }
}
