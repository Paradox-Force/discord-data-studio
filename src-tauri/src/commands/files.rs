use tauri::command;

#[command]
pub async fn select_directory() -> Result<String, String> {
    Ok(String::new())
}

#[command]
pub async fn select_folder() -> Result<String, String> {
    // Alias for select_directory
    select_directory().await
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

#[command]
pub async fn toggle_dev_tools() -> Result<bool, String> {
    // Tauri'de DevTools açma runtime'da window.open_devtools() ile yapılır
    // Bu komut sadece compatibility için boş dönüyor
    Ok(true)
}
