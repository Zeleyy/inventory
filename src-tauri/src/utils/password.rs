use argon2::{Argon2, PasswordHash, PasswordHasher, PasswordVerifier, password_hash};

pub fn hash_password(password: &str) -> password_hash::Result<String> {
    let argon2 = Argon2::default();
    let hash: PasswordHash = argon2.hash_password(password.as_bytes())?;
    Ok(hash.to_string())
}

pub fn verify_password(password: &str, hash: &str) -> bool {
    Argon2::default()
        .verify_password(password.as_bytes(), hash)
        .is_ok()
}
