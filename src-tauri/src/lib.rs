use std::{
    fs,
    path::{Path, PathBuf},
    time::SystemTime,
};

use serde::Serialize;

pub mod db;
pub mod utils;

#[tauri::command]
fn hash_password(password: String) -> Result<String, String> {
    utils::password::hash_password(&password).map_err(|e| e.to_string())
}

#[tauri::command]
fn verify_password(password: String, hash: String) -> bool {
    utils::password::verify_password(&password, &hash)
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct BackupFileResult {
    pub file_name: String,
    pub file_path: String,
}

#[tauri::command]
fn prepare_backup_path(dir_path: String, file_name: String) -> Result<BackupFileResult, String> {
    let dir = Path::new(&dir_path);

    if !dir.exists() {
        fs::create_dir_all(dir).map_err(|e| format!("Не удалось создать папку бэкапов: {}", e))?;
    }

    let file_path = dir.join(&file_name);

    Ok(BackupFileResult {
        file_name,
        file_path: file_path.to_string_lossy().into_owned(),
    })
}

#[tauri::command]
fn cleanup_old_backups(dir_path: String, max_backups: usize) -> Result<(), String> {
    let dir = Path::new(&dir_path);
    if !dir.exists() {
        return Ok(());
    }

    let entries = fs::read_dir(dir).map_err(|e| format!("Ошибка чтения папки бэкапов: {}", e))?;

    let mut db_files: Vec<(PathBuf, SystemTime)> = Vec::new();

    for entry in entries.flatten() {
        let path = entry.path();
        if path.is_file() && path.extension().and_then(|s| s.to_str()) == Some("db") {
            let time = entry
                .metadata()
                .and_then(|m| m.created().or_else(|_| m.modified()))
                .unwrap_or(SystemTime::UNIX_EPOCH);

            db_files.push((path, time));
        }
    }

    if db_files.len() <= max_backups {
        return Ok(());
    }

    db_files.sort_by(|a, b| b.1.cmp(&a.1));

    for (old_path, _) in db_files.into_iter().skip(max_backups) {
        let _ = fs::remove_file(old_path);
    }

    Ok(())
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct BackupItem {
    pub file_name: String,
    pub file_path: String,
    pub size: u64,
    pub created_at: u64,
    #[serde(rename = "type")]
    pub backup_type: String,
}

#[tauri::command]
fn get_backups(dir_path: String) -> Result<Vec<BackupItem>, String> {
    let dir = Path::new(&dir_path);

    if !dir.exists() {
        fs::create_dir_all(dir).map_err(|e| format!("Не удалось создать папку бэкапов: {}", e))?;
        return Ok(Vec::new());
    }

    let entries = fs::read_dir(dir).map_err(|e| format!("Ошибка чтения папки бэкапов: {}", e))?;

    let mut backups: Vec<BackupItem> = Vec::new();

    for entry in entries.flatten() {
        let path = entry.path();
        if path.is_file() && path.extension().and_then(|s| s.to_str()) == Some("db") {
            let file_name = entry.file_name().to_string_lossy().into_owned();

            if let Ok(meta) = entry.metadata() {
                let time = meta
                    .created()
                    .or_else(|_| meta.modified())
                    .unwrap_or(SystemTime::UNIX_EPOCH);

                let created_at = time
                    .duration_since(SystemTime::UNIX_EPOCH)
                    .map(|d| d.as_millis() as u64)
                    .unwrap_or(0);

                let backup_type = if file_name.contains("_auto_") {
                    "auto".to_string()
                } else {
                    "manual".to_string()
                };

                backups.push(BackupItem {
                    file_name,
                    file_path: path.to_string_lossy().into_owned(),
                    size: meta.len(),
                    created_at,
                    backup_type,
                });
            }
        }
    }

    backups.sort_by(|a, b| b.created_at.cmp(&a.created_at));

    Ok(backups)
}

#[tauri::command]
fn restore_backup_file(backup_file_path: String, target_db_path: String) -> Result<(), String> {
    let backup_path = Path::new(&backup_file_path);
    if !backup_path.exists() {
        return Err("Файл резервной копии не найден".to_string());
    }

    let wal_path = format!("{}-wal", target_db_path);
    let shm_path = format!("{}-shm", target_db_path);

    if Path::new(&wal_path).exists() {
        fs::remove_file(&wal_path).map_err(|e| format!("Не удалось удалить WAL-файл: {}", e))?;
    }

    if Path::new(&shm_path).exists() {
        fs::remove_file(&shm_path).map_err(|e| format!("Не удалось удалить SHM-файл: {}", e))?;
    }

    fs::copy(backup_path, &target_db_path)
        .map_err(|e| format!("Ошибка копирования файла резервной копии: {}", e))?;

    Ok(())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_store::Builder::new().build())
        .plugin(db::build_sql_plugin())
        .invoke_handler(tauri::generate_handler![
            hash_password,
            verify_password,
            prepare_backup_path,
            cleanup_old_backups,
            get_backups,
            restore_backup_file
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
