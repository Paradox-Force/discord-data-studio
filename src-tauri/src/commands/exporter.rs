use chrono::{DateTime, Local};
use regex::Regex;
use reqwest::Client;
use serde::Deserialize;
use serde_json::{json, Value};
use std::fs;
use std::io::Write;
use std::path::PathBuf;
use std::sync::atomic::{AtomicBool, Ordering};
use std::time::{Duration, Instant};
use tauri::{command, AppHandle, Emitter};
use tokio::time::sleep;

const BASE_URL: &str = "https://discord.com/api/v10";
static EXPORT_ABORTED: AtomicBool = AtomicBool::new(false);

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ExportOptions {
    pub guild_id: String,
    pub token: String,
    pub output_path: String,
    pub include_text: bool,
    pub include_images: bool,
    pub include_videos: bool,
    pub include_code_blocks: bool,
    pub include_linked_media: bool,
}

fn sanitize_filename(name: &str) -> String {
    let re = Regex::new(r#"[<>:"/\\|?*]"#).unwrap();
    let cleaned = re.replace_all(name, "_");
    let ws = Regex::new(r"\s+").unwrap();
    ws.replace_all(&cleaned, "-").to_string()
}

fn emit_progress(
    app: &AppHandle,
    stage: &str,
    current_channel: Option<&str>,
    channel_progress: f64,
    total_channels: usize,
    message_count: usize,
    media_count: usize,
    code_block_count: usize,
    error: Option<&str>,
    elapsed_ms: u64,
) {
    let _ = app.emit(
        "export-progress",
        json!({
            "stage": stage,
            "currentChannel": current_channel,
            "channelProgress": channel_progress,
            "totalChannels": total_channels,
            "messageCount": message_count,
            "mediaCount": media_count,
            "codeBlockCount": code_block_count,
            "error": error,
            "elapsedTime": elapsed_ms,
        }),
    );
}

async fn fetch_guild(client: &Client, guild_id: &str, token: &str) -> Option<Value> {
    let url = format!("{}/guilds/{}", BASE_URL, guild_id);
    let resp = client
        .get(&url)
        .header("Authorization", token)
        .send()
        .await
        .ok()?;
    if resp.status().is_success() {
        resp.json::<Value>().await.ok()
    } else {
        None
    }
}

async fn fetch_guild_channels(client: &Client, guild_id: &str, token: &str) -> Vec<Value> {
    let url = format!("{}/guilds/{}/channels", BASE_URL, guild_id);
    let Ok(resp) = client
        .get(&url)
        .header("Authorization", token)
        .send()
        .await
    else {
        return vec![];
    };
    if !resp.status().is_success() {
        return vec![];
    }
    let Ok(channels) = resp.json::<Vec<Value>>().await else {
        return vec![];
    };
    channels
        .into_iter()
        .filter(|ch| {
            let t = ch.get("type").and_then(|v| v.as_i64()).unwrap_or(-1);
            matches!(t, 0 | 5 | 15)
        })
        .collect()
}

async fn download_media(client: &Client, url: &str, filepath: &PathBuf) -> bool {
    let Ok(resp) = client
        .get(url)
        .timeout(Duration::from_secs(30))
        .send()
        .await
    else {
        return false;
    };
    if !resp.status().is_success() {
        return false;
    }
    let Ok(bytes) = resp.bytes().await else {
        return false;
    };
    fs::write(filepath, &bytes).is_ok()
}

fn is_image_ext(name: &str) -> bool {
    let lower = name.to_lowercase();
    lower.ends_with(".png")
        || lower.ends_with(".jpg")
        || lower.ends_with(".jpeg")
        || lower.ends_with(".gif")
        || lower.ends_with(".webp")
}

fn is_video_ext(name: &str) -> bool {
    let lower = name.to_lowercase();
    lower.ends_with(".mp4")
        || lower.ends_with(".mov")
        || lower.ends_with(".webm")
        || lower.ends_with(".avi")
}

#[command]
pub async fn validate_guild(guild_id: String, token: String) -> Result<Option<Value>, String> {
    let client = Client::new();
    Ok(fetch_guild(&client, &guild_id, &token).await)
}

#[command]
pub async fn abort_server_export() -> Result<(), String> {
    EXPORT_ABORTED.store(true, Ordering::SeqCst);
    Ok(())
}

#[command]
pub async fn start_server_export(app: AppHandle, options: ExportOptions) -> Result<Value, String> {
    EXPORT_ABORTED.store(false, Ordering::SeqCst);
    let start_time = Instant::now();
    let client = Client::new();

    emit_progress(&app, "init", None, 0.0, 0, 0, 0, 0, None, 0);

    let Some(guild) = fetch_guild(&client, &options.guild_id, &options.token).await else {
        let err = "Guild not found or no access";
        emit_progress(
            &app,
            "error",
            None,
            0.0,
            0,
            0,
            0,
            0,
            Some(err),
            start_time.elapsed().as_millis() as u64,
        );
        return Ok(json!({ "success": false, "error": err }));
    };

    emit_progress(
        &app,
        "channels",
        None,
        0.0,
        0,
        0,
        0,
        0,
        None,
        start_time.elapsed().as_millis() as u64,
    );

    let channels = fetch_guild_channels(&client, &options.guild_id, &options.token).await;
    if channels.is_empty() {
        let err = "No accessible channels found";
        emit_progress(
            &app,
            "error",
            None,
            0.0,
            0,
            0,
            0,
            0,
            Some(err),
            start_time.elapsed().as_millis() as u64,
        );
        return Ok(json!({ "success": false, "error": err }));
    }

    let guild_name = guild
        .get("name")
        .and_then(|v| v.as_str())
        .unwrap_or("server");
    let guild_id = guild
        .get("id")
        .and_then(|v| v.as_str())
        .unwrap_or(&options.guild_id);

    let guild_dir = PathBuf::from(&options.output_path)
        .join(format!("{}_{}", sanitize_filename(guild_name), guild_id));
    if let Err(e) = fs::create_dir_all(&guild_dir) {
        return Ok(json!({ "success": false, "error": e.to_string() }));
    }

    let code_block_re = Regex::new(r"```(\w+)?\n([\s\S]*?)```").unwrap();
    let linked_media_re =
        Regex::new(r"(?i)https?://[^\s]+\.(png|jpg|jpeg|gif|webp|mp4|mov|webm|avi)").unwrap();

    let total_channels = channels.len();
    let mut total_messages = 0usize;
    let mut total_media = 0usize;
    let mut total_code_blocks = 0usize;

    for (idx, channel) in channels.iter().enumerate() {
        if EXPORT_ABORTED.load(Ordering::SeqCst) {
            return Ok(json!({ "success": false, "error": "Export cancelled by user" }));
        }

        let ch_id = channel.get("id").and_then(|v| v.as_str()).unwrap_or("");
        let ch_name = channel
            .get("name")
            .and_then(|v| v.as_str())
            .unwrap_or("channel");
        let sanitized_ch = sanitize_filename(ch_name);
        let channel_dir = guild_dir.join(&sanitized_ch);
        let _ = fs::create_dir_all(&channel_dir);

        let pct = (idx as f64 / total_channels as f64) * 100.0;
        emit_progress(
            &app,
            "messages",
            Some(ch_name),
            pct,
            total_channels,
            total_messages,
            total_media,
            total_code_blocks,
            None,
            start_time.elapsed().as_millis() as u64,
        );

        // Fetch all messages in channel
        let mut all_msgs: Vec<Value> = Vec::new();
        let mut before: Option<String> = None;
        let mut retries = 0u8;

        loop {
            if EXPORT_ABORTED.load(Ordering::SeqCst) {
                break;
            }
            let mut req = client
                .get(format!("{}/channels/{}/messages", BASE_URL, ch_id))
                .header("Authorization", &options.token)
                .query(&[("limit", "100")]);
            if let Some(ref b) = before {
                req = req.query(&[("before", b.as_str())]);
            }

            match req.send().await {
                Ok(resp) => {
                    let status = resp.status().as_u16();
                    if status == 429 {
                        let body = resp.json::<Value>().await.unwrap_or_default();
                        let wait_secs = body
                            .get("retry_after")
                            .and_then(|v| v.as_f64())
                            .unwrap_or(5.0);
                        sleep(Duration::from_millis((wait_secs * 1000.0) as u64)).await;
                        if retries < 3 {
                            retries += 1;
                            continue;
                        }
                        break;
                    } else if status == 403 || !resp.status().is_success() {
                        break;
                    }

                    let batch = resp.json::<Vec<Value>>().await.unwrap_or_default();
                    if batch.is_empty() {
                        break;
                    }
                    total_messages += batch.len();
                    before = batch
                        .last()
                        .and_then(|m| m.get("id"))
                        .and_then(|v| v.as_str())
                        .map(|s| s.to_string());
                    all_msgs.extend(batch);
                    retries = 0;

                    emit_progress(
                        &app,
                        "messages",
                        Some(ch_name),
                        pct,
                        total_channels,
                        total_messages,
                        total_media,
                        total_code_blocks,
                        None,
                        start_time.elapsed().as_millis() as u64,
                    );
                    sleep(Duration::from_millis(600)).await;
                }
                Err(_) => {
                    if retries < 3 {
                        retries += 1;
                        sleep(Duration::from_secs(3)).await;
                        continue;
                    }
                    break;
                }
            }
        }

        // Write text archive
        if options.include_text && !all_msgs.is_empty() {
            let text_path = channel_dir.join(format!("{}.txt", sanitized_ch));
            if let Ok(mut file) = fs::File::create(&text_path) {
                for msg in &all_msgs {
                    let ts_raw = msg.get("timestamp").and_then(|v| v.as_str()).unwrap_or("");
                    let ts_fmt = DateTime::parse_from_rfc3339(ts_raw)
                        .map(|dt| {
                            dt.with_timezone(&Local)
                                .format("%d.%m.%Y %H:%M:%S")
                                .to_string()
                        })
                        .unwrap_or_else(|_| ts_raw.to_string());
                    let username = msg
                        .pointer("/author/username")
                        .and_then(|v| v.as_str())
                        .unwrap_or("unknown");
                    let disc = msg
                        .pointer("/author/discriminator")
                        .and_then(|v| v.as_str())
                        .unwrap_or("0");
                    let _ = writeln!(file, "[{}] {}#{}", ts_fmt, username, disc);
                    if let Some(content) = msg.get("content").and_then(|v| v.as_str()) {
                        if !content.is_empty() {
                            let _ = writeln!(file, "{}", content);
                        }
                    }
                    if let Some(atts) = msg.get("attachments").and_then(|v| v.as_array()) {
                        for att in atts {
                            if let Some(fname) = att.get("filename").and_then(|v| v.as_str()) {
                                let _ = writeln!(file, "[Dosya: {}]", fname);
                            }
                        }
                    }
                    let _ = writeln!(file);
                }
            }
        }

        let media_dir = channel_dir.join("media");
        let code_dir = channel_dir.join("codeblocks");
        if options.include_images || options.include_videos || options.include_linked_media {
            let _ = fs::create_dir_all(&media_dir);
        }
        if options.include_code_blocks {
            let _ = fs::create_dir_all(&code_dir);
        }

        for msg in &all_msgs {
            if EXPORT_ABORTED.load(Ordering::SeqCst) {
                break;
            }
            let msg_id = msg.get("id").and_then(|v| v.as_str()).unwrap_or("0");

            if options.include_images || options.include_videos {
                if let Some(atts) = msg.get("attachments").and_then(|v| v.as_array()) {
                    for att in atts {
                        let fname = att.get("filename").and_then(|v| v.as_str()).unwrap_or("");
                        let url = att.get("url").and_then(|v| v.as_str()).unwrap_or("");
                        if url.is_empty() {
                            continue;
                        }
                        let should_dl = (is_image_ext(fname) && options.include_images)
                            || (is_video_ext(fname) && options.include_videos);
                        if should_dl {
                            emit_progress(
                                &app,
                                "media",
                                Some(ch_name),
                                pct,
                                total_channels,
                                total_messages,
                                total_media,
                                total_code_blocks,
                                None,
                                start_time.elapsed().as_millis() as u64,
                            );
                            let dest = media_dir.join(format!("{}_{}", msg_id, fname));
                            if download_media(&client, url, &dest).await {
                                total_media += 1;
                            }
                            sleep(Duration::from_millis(250)).await;
                        }
                    }
                }
            }

            if let Some(content) = msg.get("content").and_then(|v| v.as_str()) {
                if options.include_code_blocks {
                    for (j, cap) in code_block_re.captures_iter(content).enumerate() {
                        let lang = cap.get(1).map(|m| m.as_str()).unwrap_or("txt");
                        let code = cap.get(2).map(|m| m.as_str()).unwrap_or("");
                        let dest = code_dir.join(format!("code_{}_{}.{}", msg_id, j, lang));
                        if fs::write(dest, code).is_ok() {
                            total_code_blocks += 1;
                        }
                    }
                }

                if options.include_linked_media {
                    for m in linked_media_re.find_iter(content) {
                        let url = m.as_str();
                        let should_dl = (is_image_ext(url) && options.include_images)
                            || (is_video_ext(url) && options.include_videos);
                        if should_dl {
                            let tail = url.split('/').last().unwrap_or("media");
                            let dest = media_dir.join(format!("linked_{}_{}", msg_id, tail));
                            if download_media(&client, url, &dest).await {
                                total_media += 1;
                            }
                        }
                    }
                }
            }
        }
    }

    if EXPORT_ABORTED.load(Ordering::SeqCst) {
        return Ok(json!({ "success": false, "error": "Export cancelled by user" }));
    }

    emit_progress(
        &app,
        "complete",
        None,
        100.0,
        total_channels,
        total_messages,
        total_media,
        total_code_blocks,
        None,
        start_time.elapsed().as_millis() as u64,
    );

    Ok(json!({ "success": true }))
}
