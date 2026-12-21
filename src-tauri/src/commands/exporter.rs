use tauri::command;

#[command]
pub async fn validate_guild(_guild_id: String) -> Result<bool, String> {
    Ok(true)
}

#[command]
pub async fn start_server_export(_guild_id: String) -> Result<(), String> {
    Ok(())
}

#[command]
pub async fn abort_server_export() -> Result<(), String> {
    Ok(())
}
