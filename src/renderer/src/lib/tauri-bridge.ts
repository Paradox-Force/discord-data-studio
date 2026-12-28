import { invoke } from '@tauri-apps/api/core';
import { listen } from '@tauri-apps/api/event';

// Tauri komutlarını window.api interface'ine bağla
export function initTauriBridge() {
  // @ts-ignore
  window.api = {
    // File operations
    selectFolder: () => invoke('select_folder'),
    selectDirectory: () => invoke('select_directory'),
    downloadAttachments: (data: any) => invoke('download_attachments', data),
    saveArchive: (data: any) => invoke('save_archive', data),
    loadArchive: () => invoke('load_archive'),
    toggleDevTools: () => invoke('toggle_dev_tools'),

    // Watcher operations
    startWatcher: (token: string) => invoke('start_watcher', { token }),
    getAllLogs: () => invoke('get_all_logs'),
    syncChannelCache: (channelId: string) => invoke('sync_channel_cache', { channelId }),

    // Config operations
    getConfig: () => invoke('get_config'),
    updateConfig: (config: any) => invoke('update_config', { config }),

    // User tracking operations
    addTrackedUser: (user: any) => invoke('add_tracked_user', { user }),
    removeTrackedUser: (userId: string) => invoke('remove_tracked_user', { userId }),
    getUserChangeLogs: () => invoke('get_user_change_logs'),
    fetchUserInfo: (userId: string, token: string) => invoke('fetch_user_info', { userId, token }),
    forceCheckUsers: () => invoke('force_check_users'),

    // Server export operations
    validateGuild: (guildId: string, token: string) => invoke('validate_guild', { guildId, token }),
    startServerExport: (options: any) => invoke('start_server_export', { options }),
    abortServerExport: () => invoke('abort_server_export'),
    
    // Event listeners for export progress
    onExportProgress: (callback: (progress: any) => void) => {
      const unlisten = listen('export-progress', (event) => {
        callback(event.payload);
      });
      
      // Return cleanup function
      return () => {
        unlisten.then(fn => fn());
      };
    },

    // Server upload operations
    startServerUpload: (options: any) => invoke('start_server_upload', { options }),
    abortServerUpload: () => invoke('abort_server_upload'),
    
    // Event listeners for upload progress
    onUploadProgress: (callback: (progress: any) => void) => {
      const unlisten = listen('upload-progress', (event) => {
        callback(event.payload);
      });
      
      // Return cleanup function
      return () => {
        unlisten.then(fn => fn());
      };
    },
    // Updater operations
    checkForUpdates: () => invoke('check_for_updates'),
    openReleaseUrl: (url: string) => invoke('open_release_url', { url }),
  };
}
