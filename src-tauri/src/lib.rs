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

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_store::Builder::new().build())
        .plugin(db::build_sql_plugin())
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![hash_password, verify_password])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
