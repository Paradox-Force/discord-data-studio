use tauri::command;

#[command]
pub async fn get_config() -> Result<String, String> {
    Ok("{}".to_string())
}

#[command]
pub async fn update_config(_config: String) -> Result<(), String> {
    Ok(())
}
