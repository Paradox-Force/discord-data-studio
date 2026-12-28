use crate::commands::config::{app_data_dir, load_config_sync, update_config_sync};
use futures_util::{SinkExt, StreamExt};
use reqwest::Client;
use serde_json::{json, Value};
use std::fs;
use std::path::PathBuf;
use std::sync::atomic::{AtomicU64, Ordering};
use std::time::Duration;
use tauri::command;
use tokio::time::sleep;
use tokio_tungstenite::{connect_async, tungstenite::Message};

static WATCHER_GENERATION: AtomicU64 = AtomicU64::new(0);

fn archives_dir() -> PathBuf {
    let dir = app_data_dir().join("archives");
    let _ = fs::create_dir_all(&dir);
    dir
}

fn channel_log_path(user_id: &str, channel_id: &str) -> PathBuf {
    let dir = archives_dir().join(user_id);
    let _ = fs::create_dir_all(&dir);
    dir.join(format!("{}.json", channel_id))
}

fn current_user_id() -> String {
    load_config_sync()
        .get("lastUserId")
        .and_then(|v| v.as_str())
        .unwrap_or("unknown")
        .to_string()
}

fn read_channel_logs(path: &PathBuf) -> Vec<Value> {
    if let Ok(content) = fs::read_to_string(path) {
        if let Ok(arr) = serde_json::from_str::<Vec<Value>>(&content) {
            return arr;
        }
    }
    vec![]
}

fn write_channel_logs(path: &PathBuf, logs: &[Value]) {
    if let Ok(serialized) = serde_json::to_string_pretty(logs) {
        let _ = fs::write(path, serialized);
    }
}

fn handle_gateway_dispatch(event_name: &str, data: Value) {
    let user_id = current_user_id();
    match event_name {
        "MESSAGE_CREATE" => {
            let Some(channel_id) = data.get("channel_id").and_then(|v| v.as_str()) else {
                return;
            };
            let path = channel_log_path(&user_id, channel_id);
            let mut logs = read_channel_logs(&path);
            let msg_id = data.get("id").and_then(|v| v.as_str()).unwrap_or("");
            if !logs
                .iter()
                .any(|m| m.get("id").and_then(|v| v.as_str()) == Some(msg_id))
            {
                logs.push(data);
                write_channel_logs(&path, &logs);
            }
        }
        "MESSAGE_UPDATE" => {
            let Some(channel_id) = data.get("channel_id").and_then(|v| v.as_str()) else {
                return;
            };
            let Some(msg_id) = data.get("id").and_then(|v| v.as_str()) else {
                return;
            };
            let path = channel_log_path(&user_id, channel_id);
            let mut logs = read_channel_logs(&path);
            if let Some(existing) = logs
                .iter_mut()
                .find(|m| m.get("id").and_then(|v| v.as_str()) == Some(msg_id))
            {
                if let Some(content) = data.get("content") {
                    existing["content"] = content.clone();
                }
                existing["updated"] = json!(true);
                write_channel_logs(&path, &logs);
            }
        }
        "MESSAGE_DELETE" => {
            let Some(channel_id) = data.get("channel_id").and_then(|v| v.as_str()) else {
                return;
            };
            let Some(msg_id) = data.get("id").and_then(|v| v.as_str()) else {
                return;
            };
            let path = channel_log_path(&user_id, channel_id);
            let mut logs = read_channel_logs(&path);
            let mut changed = false;
            for m in logs.iter_mut() {
                if m.get("id").and_then(|v| v.as_str()) == Some(msg_id) {
                    m["deleted"] = json!(true);
                    changed = true;
                }
            }
            if changed {
                write_channel_logs(&path, &logs);
            }
        }
        _ => {}
    }
}

async fn run_watcher_loop(token: String, gen: u64) {
    loop {
        if WATCHER_GENERATION.load(Ordering::SeqCst) != gen {
            break;
        }

        let Ok((ws_stream, _)) = connect_async("wss://gateway.discord.gg/?v=9&encoding=json").await
        else {
            sleep(Duration::from_secs(5)).await;
            continue;
        };

        let (mut write, mut read) = ws_stream.split();
        let mut identified = false;

        while let Some(msg) = read.next().await {
            if WATCHER_GENERATION.load(Ordering::SeqCst) != gen {
                return;
            }
            let Ok(Message::Text(text)) = msg else {
                continue;
            };
            let Ok(payload) = serde_json::from_str::<Value>(&text) else {
                continue;
            };

            let op = payload.get("op").and_then(|v| v.as_i64()).unwrap_or(-1);
            match op {
                10 => {
                    // HELLO -> send IDENTIFY once
                    if !identified {
                        identified = true;
                        let identify = json!({
                            "op": 2,
                            "d": {
                                "token": token,
                                "properties": {
                                    "os": "windows",
                                    "browser": "chrome",
                                    "device": "pc"
                                }
                            }
                        });
                        let _ = write.send(Message::Text(identify.to_string())).await;
                    }
                }
                0 => {
                    if let (Some(t), Some(d)) = (
                        payload.get("t").and_then(|v| v.as_str()),
                        payload.get("d").cloned(),
                    ) {
                        handle_gateway_dispatch(t, d);
                    }
                }
                _ => {}
            }
        }

        sleep(Duration::from_secs(5)).await;
    }
}

#[command]
pub async fn start_watcher(token: String) -> Result<bool, String> {
    let _ = update_config_sync(json!({ "discordToken": token }));

    let gen = WATCHER_GENERATION.fetch_add(1, Ordering::SeqCst) + 1;
    let cfg = load_config_sync();
    let track_deleted = cfg
        .get("trackDeletedMessages")
        .and_then(|v| v.as_bool())
        .unwrap_or(false);

    if !track_deleted {
        return Ok(false);
    }

    tokio::spawn(async move {
        run_watcher_loop(token, gen).await;
    });

    Ok(true)
}

#[command]
pub async fn get_all_logs() -> Result<Vec<Value>, String> {
    let user_id = current_user_id();
    let user_dir = archives_dir().join(&user_id);
    let mut all = Vec::new();

    if let Ok(entries) = fs::read_dir(&user_dir) {
        for entry in entries.filter_map(|e| e.ok()) {
            let path = entry.path();
            if path.extension().and_then(|s| s.to_str()) == Some("json") {
                all.extend(read_channel_logs(&path));
            }
        }
    }

    Ok(all)
}

#[command]
pub async fn sync_channel_cache(channel_id: String) -> Result<bool, String> {
    let cfg = load_config_sync();
    let Some(token) = cfg.get("discordToken").and_then(|v| v.as_str()) else {
        return Ok(false);
    };

    let client = Client::new();
    let resp = client
        .get(format!(
            "https://discord.com/api/v9/channels/{}/messages",
            channel_id
        ))
        .header("Authorization", token)
        .query(&[("limit", "100")])
        .send()
        .await
        .map_err(|e| e.to_string())?;

    if !resp.status().is_success() {
        return Ok(false);
    }

    let fetched = resp.json::<Vec<Value>>().await.unwrap_or_default();
    let user_id = current_user_id();
    let path = channel_log_path(&user_id, &channel_id);
    let mut existing = read_channel_logs(&path);

    for msg in fetched {
        let msg_id = msg.get("id").and_then(|v| v.as_str()).unwrap_or("");
        if !existing
            .iter()
            .any(|m| m.get("id").and_then(|v| v.as_str()) == Some(msg_id))
        {
            existing.push(msg);
        }
    }

    write_channel_logs(&path, &existing);
    Ok(true)
}
