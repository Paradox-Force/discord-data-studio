use tauri::command;

#[command]
pub async fn select_directory() -> Result<String, String> {
    Ok(String::new())
}

#[command]
pub async fn download_attachments(_urls: Vec<String>) -> Result<(), String> {
    Ok(())
}

#[command]
pub async fn save_archive(_data: String) -> Result<(), String> {
    Ok(())
}

#[command]
pub async fn load_archive() -> Result<String, String> {
    Ok("{}".to_string())
}
