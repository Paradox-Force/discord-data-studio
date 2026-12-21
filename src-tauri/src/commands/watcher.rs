use tauri::command;

#[command]
pub async fn start_watcher() -> Result<(), String> {
    Ok(())
}

#[command]
pub async fn get_all_logs() -> Result<Vec<String>, String> {
    Ok(vec![])
}

#[command]
pub async fn sync_channel_cache() -> Result<(), String> {
    Ok(())
}
