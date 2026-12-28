use serde_json::{json, Map, Value};
use std::fs;
use std::path::PathBuf;
use std::sync::Mutex;
use tauri::command;

static CONFIG_LOCK: Mutex<()> = Mutex::new(());

pub fn app_data_dir() -> PathBuf {
    let base = dirs::data_dir().unwrap_or_else(|| PathBuf::from("."));
    let dir = base.join("discord-data-studio");
    let _ = fs::create_dir_all(&dir);
    dir
}

fn config_path() -> PathBuf {
    app_data_dir().join("config.json")
}

fn default_config() -> Value {
    json!({
        "isTrayEnabled": true,
        "isLoggingEnabled": true,
        "trackDeletedMessages": false,
        "trackedUsers": []
    })
}

pub fn load_config_sync() -> Value {
    let _guard = CONFIG_LOCK.lock().unwrap_or_else(|e| e.into_inner());
    let mut cfg = default_config();
    let path = config_path();
    if let Ok(content) = fs::read_to_string(&path) {
        if let Ok(Value::Object(parsed)) = serde_json::from_str::<Value>(&content) {
            if let Some(obj) = cfg.as_object_mut() {
                for (k, v) in parsed {
                    obj.insert(k, v);
                }
            }
        }
    }
    cfg
}

pub fn update_config_sync(patch: Value) -> Result<Value, String> {
    let _guard = CONFIG_LOCK.lock().unwrap_or_else(|e| e.into_inner());
    let path = config_path();
    let mut current = default_config();
    if let Ok(content) = fs::read_to_string(&path) {
        if let Ok(Value::Object(parsed)) = serde_json::from_str::<Value>(&content) {
            if let Some(obj) = current.as_object_mut() {
                for (k, v) in parsed {
                    obj.insert(k, v);
                }
            }
        }
    }

    if let (Some(curr_obj), Value::Object(patch_map)) = (current.as_object_mut(), patch) {
        merge_map(curr_obj, patch_map);
    }

    let serialized = serde_json::to_string_pretty(&current).map_err(|e| e.to_string())?;
    fs::write(&path, serialized).map_err(|e| e.to_string())?;
    Ok(current)
}

fn merge_map(target: &mut Map<String, Value>, source: Map<String, Value>) {
    for (k, v) in source {
        if v.is_null() {
            target.remove(&k);
        } else {
            target.insert(k, v);
        }
    }
}

#[command]
pub async fn get_config() -> Result<Value, String> {
    Ok(load_config_sync())
}

#[command]
pub async fn update_config(config: Value) -> Result<(), String> {
    update_config_sync(config)?;
    Ok(())
}
