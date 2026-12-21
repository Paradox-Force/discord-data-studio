use tauri::command;

#[command]
pub async fn start_server_upload(data: String) -> Result<(), String> {
    Ok(())
}

#[command]
pub async fn abort_server_upload() -> Result<(), String> {
    Ok(())
}
