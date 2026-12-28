use regex::Regex;
use reqwest::{multipart, Client};
use serde::Deserialize;
use serde_json::{json, Value};
use std::fs;
use std::path::PathBuf;
use std::sync::atomic::{AtomicBool, Ordering};
use std::time::{Duration, Instant};
use tauri::{command, AppHandle, Emitter};
use tokio::time::sleep;

const BASE_URL: &str = "https://discord.com/api/v10";
static UPLOAD_ABORTED: AtomicBool = AtomicBool::new(false);

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct UploadOptions {
    pub guild_id: String,
    pub token: String,
    pub import_path: String,
    pub base_name: String,
}

fn sanitize_channel_name(name: &str) -> String {
    let lower = name.to_lowercase();
    let ws = Regex::new(r"\s+").unwrap();
    let dashed = ws.replace_all(&lower, "-");
    let valid = Regex::new(r"[^a-z0-9\-_]").unwrap();
    let cleaned = valid.replace_all(&dashed, "").to_string();
    cleaned.chars().take(100).collect()
}

fn emit_upload_progress(
    app: &AppHandle,
    stage: &str,
    current_folder: Option<&str>,
    folder_progress: f64,
    total_folders: usize,
    uploaded_messages: usize,
    uploaded_media: usize,
    uploaded_code_blocks: usize,
    error: Option<&str>,
    elapsed_ms: u64,
) {
    let _ = app.emit(
        "upload-progress",
        json!({
            "stage": stage,
            "currentFolder": current_folder,
            "folderProgress": folder_progress,
            "totalFolders": total_folders,
            "uploadedMessages": uploaded_messages,
            "uploadedMedia": uploaded_media,
            "uploadedCodeBlocks": uploaded_code_blocks,
            "error": error,
            "elapsedTime": elapsed_ms,
        }),
    );
}

async fn create_discord_channel(
    client: &Client,
    guild_id: &str,
    name: &str,
    channel_type: u8,
    parent_id: Option<&str>,
    position: usize,
    token: &str,
) -> Option<String> {
    let mut body = json!({
        "name": name,
        "type": channel_type,
        "position": position
    });
    if let Some(pid) = parent_id {
        body["parent_id"] = json!(pid);
    }

    let resp = client
        .post(format!("{}/guilds/{}/channels", BASE_URL, guild_id))
        .header("Authorization", token)
        .json(&body)
        .send()
        .await
        .ok()?;
    if resp.status().is_success() {
        let data = resp.json::<Value>().await.ok()?;
        data.get("id")
            .and_then(|v| v.as_str())
            .map(|s| s.to_string())
    } else {
        None
    }
}

async fn send_message(client: &Client, channel_id: &str, content: &str, token: &str) -> bool {
    let resp = client
        .post(format!("{}/channels/{}/messages", BASE_URL, channel_id))
        .header("Authorization", token)
        .json(&json!({ "content": content }))
        .send()
        .await;

    match resp {
        Ok(r) if r.status().is_success() => true,
        Ok(r) if r.status().as_u16() == 429 => {
            let body = r.json::<Value>().await.unwrap_or_default();
            let wait = body
                .get("retry_after")
                .and_then(|v| v.as_f64())
                .unwrap_or(2.0);
            sleep(Duration::from_millis((wait * 1000.0) as u64)).await;
            false
        }
        _ => false,
    }
}

async fn upload_file(client: &Client, channel_id: &str, filepath: &PathBuf, token: &str) -> bool {
    let Ok(bytes) = fs::read(filepath) else {
        return false;
    };
    let filename = filepath
        .file_name()
        .and_then(|n| n.to_str())
        .unwrap_or("file")
        .to_string();

    let part = multipart::Part::bytes(bytes).file_name(filename);
    let form = multipart::Form::new().part("file", part);

    let resp = client
        .post(format!("{}/channels/{}/messages", BASE_URL, channel_id))
        .header("Authorization", token)
        .multipart(form)
        .send()
        .await;

    match resp {
        Ok(r) if r.status().is_success() => true,
        Ok(r) if r.status().as_u16() == 429 => {
            let body = r.json::<Value>().await.unwrap_or_default();
            let wait = body
                .get("retry_after")
                .and_then(|v| v.as_f64())
                .unwrap_or(2.0);
            sleep(Duration::from_millis((wait * 1000.0) as u64)).await;
            false
        }
        _ => false,
    }
}

#[command]
pub async fn abort_server_upload() -> Result<(), String> {
    UPLOAD_ABORTED.store(true, Ordering::SeqCst);
    Ok(())
}

#[command]
pub async fn start_server_upload(app: AppHandle, options: UploadOptions) -> Result<Value, String> {
    UPLOAD_ABORTED.store(false, Ordering::SeqCst);
    let start_time = Instant::now();
    let client = Client::new();

    emit_upload_progress(&app, "init", None, 0.0, 0, 0, 0, 0, None, 0);

    let import_dir = PathBuf::from(&options.import_path);
    let Ok(entries) = fs::read_dir(&import_dir) else {
        let err = "Import klasörü okunamadı";
        emit_upload_progress(&app, "error", None, 0.0, 0, 0, 0, 0, Some(err), 0);
        return Ok(json!({ "success": false, "error": err }));
    };

    let folders: Vec<PathBuf> = entries
        .filter_map(|e| e.ok().map(|entry| entry.path()))
        .filter(|p| p.is_dir())
        .collect();

    if folders.is_empty() {
        let err = "Yüklenecek kanal klasörü bulunamadı";
        emit_upload_progress(&app, "error", None, 0.0, 0, 0, 0, 0, Some(err), 0);
        return Ok(json!({ "success": false, "error": err }));
    }

    let total_folders = folders.len();
    emit_upload_progress(
        &app,
        "categories",
        None,
        0.0,
        total_folders,
        0,
        0,
        0,
        None,
        start_time.elapsed().as_millis() as u64,
    );

    let category_name = if options.base_name.trim().is_empty() {
        "imported-archive"
    } else {
        options.base_name.trim()
    };

    let category_id = create_discord_channel(
        &client,
        &options.guild_id,
        category_name,
        4,
        None,
        0,
        &options.token,
    )
    .await;

    let mut uploaded_messages = 0usize;
    let mut uploaded_media = 0usize;
    let mut uploaded_code_blocks = 0usize;

    for (idx, folder) in folders.iter().enumerate() {
        if UPLOAD_ABORTED.load(Ordering::SeqCst) {
            return Ok(json!({ "success": false, "error": "Upload cancelled by user" }));
        }

        let folder_name = folder
            .file_name()
            .and_then(|n| n.to_str())
            .unwrap_or("channel");
        let ch_name = sanitize_channel_name(folder_name);
        let pct = (idx as f64 / total_folders as f64) * 100.0;

        emit_upload_progress(
            &app,
            "channels",
            Some(folder_name),
            pct,
            total_folders,
            uploaded_messages,
            uploaded_media,
            uploaded_code_blocks,
            None,
            start_time.elapsed().as_millis() as u64,
        );

        let Some(channel_id) = create_discord_channel(
            &client,
            &options.guild_id,
            &ch_name,
            0,
            category_id.as_deref(),
            idx,
            &options.token,
        )
        .await
        else {
            continue;
        };

        emit_upload_progress(
            &app,
            "uploading",
            Some(folder_name),
            pct,
            total_folders,
            uploaded_messages,
            uploaded_media,
            uploaded_code_blocks,
            None,
            start_time.elapsed().as_millis() as u64,
        );

        // Upload .txt files in channel folder
        if let Ok(files) = fs::read_dir(folder) {
            for f in files.filter_map(|e| e.ok().map(|x| x.path())) {
                if f.extension().and_then(|s| s.to_str()) == Some("txt") {
                    if let Ok(text) = fs::read_to_string(&f) {
                        for chunk in text.as_bytes().chunks(1800) {
                            if UPLOAD_ABORTED.load(Ordering::SeqCst) {
                                break;
                            }
                            let chunk_str = String::from_utf8_lossy(chunk).to_string();
                            if send_message(&client, &channel_id, &chunk_str, &options.token).await
                            {
                                uploaded_messages += 1;
                            }
                            sleep(Duration::from_millis(700)).await;
                        }
                    }
                }
            }
        }

        // Upload media files
        let media_dir = folder.join("media");
        if media_dir.is_dir() {
            if let Ok(files) = fs::read_dir(&media_dir) {
                for f in files.filter_map(|e| e.ok().map(|x| x.path())) {
                    if UPLOAD_ABORTED.load(Ordering::SeqCst) {
                        break;
                    }
                    if f.is_file() && upload_file(&client, &channel_id, &f, &options.token).await {
                        uploaded_media += 1;
                    }
                    sleep(Duration::from_millis(700)).await;
                }
            }
        }

        // Upload codeblock files
        let code_dir = folder.join("codeblocks");
        if code_dir.is_dir() {
            if let Ok(files) = fs::read_dir(&code_dir) {
                for f in files.filter_map(|e| e.ok().map(|x| x.path())) {
                    if UPLOAD_ABORTED.load(Ordering::SeqCst) {
                        break;
                    }
                    if f.is_file() && upload_file(&client, &channel_id, &f, &options.token).await {
                        uploaded_code_blocks += 1;
                    }
                    sleep(Duration::from_millis(700)).await;
                }
            }
        }
    }

    emit_upload_progress(
        &app,
        "complete",
        None,
        100.0,
        total_folders,
        uploaded_messages,
        uploaded_media,
        uploaded_code_blocks,
        None,
        start_time.elapsed().as_millis() as u64,
    );

    Ok(json!({ "success": true }))
}
