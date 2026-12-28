// Prevents additional console window on Windows in release
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod commands;

use commands::*;

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_shell::init())
        .invoke_handler(tauri::generate_handler![
            // Config commands
            config::get_config,
            config::update_config,
            
            // Watcher commands
            watcher::start_watcher,
            watcher::get_all_logs,
            watcher::sync_channel_cache,
            
            // User tracking commands
            tracker::add_tracked_user,
            tracker::remove_tracked_user,
            tracker::get_user_change_logs,
            tracker::fetch_user_info,
            tracker::force_check_users,
            
            // Server export commands
            exporter::validate_guild,
            exporter::start_server_export,
            exporter::abort_server_export,
            
            // Server upload commands
            uploader::start_server_upload,
            uploader::abort_server_upload,
            
            // File operation commands
            files::select_directory,
            files::select_folder,
            files::download_attachments,
            files::save_archive,
            files::load_archive,
            files::toggle_dev_tools,

            // Updater commands
            updater::check_for_updates,
            updater::open_release_url,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
