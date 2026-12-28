use reqwest::Client;
use serde_json::{json, Value};
use std::time::Duration;
use tauri::{command, AppHandle};
use tauri_plugin_shell::ShellExt;

const GITHUB_RELEASES_API: &str =
    "https://api.github.com/repos/Paradox-Force/discord-data-studio/releases/latest";
const GITHUB_RELEASES_PAGE: &str =
    "https://github.com/Paradox-Force/discord-data-studio/releases";

fn parse_semver(v: &str) -> (u64, u64, u64) {
    let trimmed = v.trim().trim_start_matches(['v', 'V']);
    let mut parts = trimmed.split('.');
    let major = parts.next().and_then(|s| s.parse::<u64>().ok()).unwrap_or(0);
    let minor = parts.next().and_then(|s| s.parse::<u64>().ok()).unwrap_or(0);
    let patch = parts
        .next()
        .and_then(|s| s.split('-').next())
        .and_then(|s| s.parse::<u64>().ok())
        .unwrap_or(0);
    (major, minor, patch)
}

#[command]
pub async fn check_for_updates() -> Result<Value, String> {
    let current_version = env!("CARGO_PKG_VERSION");
    let client = Client::new();

    let resp = client
        .get(GITHUB_RELEASES_API)
        .header(
            "User-Agent",
            format!("discord-data-studio/{}", current_version),
        )
        .header("Accept", "application/vnd.github+json")
        .timeout(Duration::from_secs(10))
        .send()
        .await;

    match resp {
        Ok(r) if r.status().is_success() => {
            let body = r.json::<Value>().await.unwrap_or_default();
            let tag = body
                .get("tag_name")
                .and_then(|v| v.as_str())
                .unwrap_or(current_version);
            let latest_clean = tag.trim().trim_start_matches(['v', 'V']).to_string();
            let release_url = body
                .get("html_url")
                .and_then(|v| v.as_str())
                .unwrap_or(GITHUB_RELEASES_PAGE)
                .to_string();
            let release_name = body
                .get("name")
                .and_then(|v| v.as_str())
                .unwrap_or(tag)
                .to_string();

            let has_update = parse_semver(&latest_clean) > parse_semver(current_version);

            Ok(json!({
                "currentVersion": current_version,
                "latestVersion": latest_clean,
                "hasUpdate": has_update,
                "releaseUrl": release_url,
                "releaseName": release_name,
                "error": null
            }))
        }
        Ok(r) => Ok(json!({
            "currentVersion": current_version,
            "latestVersion": current_version,
            "hasUpdate": false,
            "releaseUrl": GITHUB_RELEASES_PAGE,
            "releaseName": null,
            "error": format!("GitHub API HTTP {}", r.status().as_u16())
        })),
        Err(e) => Ok(json!({
            "currentVersion": current_version,
            "latestVersion": current_version,
            "hasUpdate": false,
            "releaseUrl": GITHUB_RELEASES_PAGE,
            "releaseName": null,
            "error": e.to_string()
        })),
    }
}

#[command]
pub async fn open_release_url(app: AppHandle, url: String) -> Result<(), String> {
    if !url.starts_with("https://github.com/") {
        return Err("Invalid release URL".to_string());
    }
    #[allow(deprecated)]
    app.shell().open(&url, None).map_err(|e| e.to_string())
}
