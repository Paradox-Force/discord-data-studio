use crate::commands::config::{app_data_dir, load_config_sync, update_config_sync};
use chrono::Utc;
use reqwest::Client;
use serde_json::{json, Map, Value};
use std::fs;
use std::path::PathBuf;
use tauri::command;

fn tracking_dir() -> PathBuf {
    let dir = app_data_dir().join("user_tracking");
    let _ = fs::create_dir_all(&dir);
    dir
}

fn logs_file() -> PathBuf {
    tracking_dir().join("logs.json")
}

fn cache_file() -> PathBuf {
    tracking_dir().join("cache.json")
}

fn read_logs() -> Vec<Value> {
    if let Ok(content) = fs::read_to_string(logs_file()) {
        if let Ok(arr) = serde_json::from_str::<Vec<Value>>(&content) {
            return arr;
        }
    }
    vec![]
}

fn write_logs(logs: &[Value]) {
    if let Ok(s) = serde_json::to_string_pretty(logs) {
        let _ = fs::write(logs_file(), s);
    }
}

fn read_cache() -> Map<String, Value> {
    if let Ok(content) = fs::read_to_string(cache_file()) {
        if let Ok(Value::Object(map)) = serde_json::from_str::<Value>(&content) {
            return map;
        }
    }
    Map::new()
}

fn write_cache(cache: &Map<String, Value>) {
    if let Ok(s) = serde_json::to_string_pretty(cache) {
        let _ = fs::write(cache_file(), s);
    }
}

async fn fetch_discord_user(client: &Client, user_id: &str, token: &str) -> Option<Value> {
    let resp = client
        .get(format!("https://discord.com/api/v9/users/{}", user_id))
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

#[command]
pub async fn add_tracked_user(user: Value) -> Result<Value, String> {
    let cfg = load_config_sync();
    let mut tracked = cfg
        .get("trackedUsers")
        .and_then(|v| v.as_array())
        .cloned()
        .unwrap_or_default();

    let new_id = user.get("userId").and_then(|v| v.as_str()).unwrap_or("");
    if tracked
        .iter()
        .any(|u| u.get("userId").and_then(|v| v.as_str()) == Some(new_id))
    {
        return Ok(json!({ "success": false, "error": "User already tracked" }));
    }

    tracked.push(user.clone());
    update_config_sync(json!({ "trackedUsers": tracked }))?;

    if let Some(token) = cfg.get("discordToken").and_then(|v| v.as_str()) {
        let client = Client::new();
        if let Some(info) = fetch_discord_user(&client, new_id, token).await {
            let mut cache = read_cache();
            cache.insert(new_id.to_string(), info);
            write_cache(&cache);
        }
    }

    Ok(json!({ "success": true }))
}

#[command]
pub async fn remove_tracked_user(user_id: String) -> Result<Value, String> {
    let cfg = load_config_sync();
    let tracked: Vec<Value> = cfg
        .get("trackedUsers")
        .and_then(|v| v.as_array())
        .cloned()
        .unwrap_or_default()
        .into_iter()
        .filter(|u| u.get("userId").and_then(|v| v.as_str()) != Some(user_id.as_str()))
        .collect();

    update_config_sync(json!({ "trackedUsers": tracked }))?;
    Ok(json!({ "success": true }))
}

#[command]
pub async fn get_user_change_logs() -> Result<Vec<Value>, String> {
    Ok(read_logs())
}

#[command]
pub async fn fetch_user_info(user_id: String, token: String) -> Result<Option<Value>, String> {
    if token.trim().is_empty() {
        return Ok(None);
    }
    let client = Client::new();
    Ok(fetch_discord_user(&client, &user_id, &token).await)
}

#[command]
pub async fn force_check_users() -> Result<Value, String> {
    let cfg = load_config_sync();
    let Some(token) = cfg.get("discordToken").and_then(|v| v.as_str()) else {
        return Ok(json!({ "success": false, "error": "No token" }));
    };

    let tracked = cfg
        .get("trackedUsers")
        .and_then(|v| v.as_array())
        .cloned()
        .unwrap_or_default();

    let client = Client::new();
    let mut cache = read_cache();
    let mut logs = read_logs();
    let now = Utc::now().timestamp_millis();

    for user in tracked {
        let Some(uid) = user.get("userId").and_then(|v| v.as_str()) else {
            continue;
        };
        let Some(latest) = fetch_discord_user(&client, uid, token).await else {
            continue;
        };

        if let Some(prev) = cache.get(uid) {
            let fields = [
                ("username", "username"),
                ("globalName", "global_name"),
                ("avatar", "avatar"),
                ("banner", "banner"),
            ];
            for (change_type, key) in fields {
                let old_val = prev.get(key).and_then(|v| v.as_str()).unwrap_or("");
                let new_val = latest.get(key).and_then(|v| v.as_str()).unwrap_or("");
                if old_val != new_val {
                    let username = latest
                        .get("username")
                        .and_then(|v| v.as_str())
                        .unwrap_or(uid);
                    logs.push(json!({
                        "id": format!("{}_{}_{}", uid, change_type, now),
                        "userId": uid,
                        "username": username,
                        "changeType": change_type,
                        "oldValue": old_val,
                        "newValue": new_val,
                        "timestamp": now,
                    }));
                }
            }
        }

        cache.insert(uid.to_string(), latest);
    }

    write_cache(&cache);
    write_logs(&logs);
    Ok(json!({ "success": true }))
}
