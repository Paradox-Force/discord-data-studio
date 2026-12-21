use tauri::command;

#[command]
pub async fn add_tracked_user(user_id: String) -> Result<(), String> {
    Ok(())
}

#[command]
pub async fn remove_tracked_user(user_id: String) -> Result<(), String> {
    Ok(())
}

#[command]
pub async fn get_user_change_logs() -> Result<Vec<String>, String> {
    Ok(vec![])
}

#[command]
pub async fn fetch_user_info(user_id: String) -> Result<String, String> {
    Ok("{}".to_string())
}

#[command]
pub async fn force_check_users() -> Result<(), String> {
    Ok(())
}
