use serde_json::{json, Value};
use std::fs;
use std::path::PathBuf;
use tauri::{command, WebviewWindow};

#[command]
pub async fn select_directory() -> Result<Option<String>, String> {
    let folder = rfd::AsyncFileDialog::new()
        .set_title("Klasör Seç")
        .pick_folder()
        .await;

    Ok(folder.map(|f| f.path().to_string_lossy().to_string()))
}

#[command]
pub async fn select_folder() -> Result<Option<String>, String> {
    select_directory().await
}

#[command]
pub async fn download_attachments(
    _channel_id: Option<String>,
    attachments: Vec<Value>,
    output_path: Option<String>,
) -> Result<Value, String> {
    let base_dir = match output_path {
        Some(p) if !p.trim().is_empty() => PathBuf::from(p),
        _ => dirs::download_dir()
            .unwrap_or_else(|| PathBuf::from("."))
            .join("DiscordDataStudio"),
    };

    let img_dir = base_dir.join("images");
    fs::create_dir_all(&img_dir).map_err(|e| e.to_string())?;

    let client = reqwest::Client::new();
    let mut results = Vec::new();

    for att in attachments {
        let url = att.get("url").and_then(|v| v.as_str()).unwrap_or("");
        let filename = att
            .get("filename")
            .and_then(|v| v.as_str())
            .unwrap_or("attachment");
        let save_name = att
            .get("saveName")
            .and_then(|v| v.as_str())
            .unwrap_or(filename);

        if url.is_empty() {
            results.push(json!({ "filename": filename, "success": false }));
            continue;
        }

        let file_path = img_dir.join(save_name);
        match client.get(url).send().await {
            Ok(resp) if resp.status().is_success() => match resp.bytes().await {
                Ok(bytes) => match fs::write(&file_path, &bytes) {
                    Ok(_) => results.push(json!({ "filename": filename, "success": true })),
                    Err(_) => results.push(json!({ "filename": filename, "success": false })),
                },
                Err(_) => results.push(json!({ "filename": filename, "success": false })),
            },
            _ => results.push(json!({ "filename": filename, "success": false })),
        }
    }

    Ok(json!({ "success": true, "results": results }))
}

#[command]
pub async fn save_archive(filename: Option<String>, data: Value) -> Result<bool, String> {
    let default_name = filename.unwrap_or_else(|| "discord_export.json".to_string());
    let file = rfd::AsyncFileDialog::new()
        .set_file_name(&default_name)
        .add_filter("JSON", &["json"])
        .save_file()
        .await;

    if let Some(handle) = file {
        let content = serde_json::to_string_pretty(&data).map_err(|e| e.to_string())?;
        fs::write(handle.path(), content).map_err(|e| e.to_string())?;
        Ok(true)
    } else {
        Ok(false)
    }
}

#[command]
pub async fn load_archive() -> Result<Option<Value>, String> {
    let file = rfd::AsyncFileDialog::new()
        .add_filter("JSON", &["json"])
        .pick_file()
        .await;

    if let Some(handle) = file {
        let content = fs::read_to_string(handle.path()).map_err(|e| e.to_string())?;
        let parsed: Value = serde_json::from_str(&content).map_err(|e| e.to_string())?;
        Ok(Some(parsed))
    } else {
        Ok(None)
    }
}

#[command]
pub async fn toggle_dev_tools(window: WebviewWindow) -> Result<bool, String> {
    if window.is_devtools_open() {
        window.close_devtools();
    } else {
        window.open_devtools();
    }
    Ok(true)
}
