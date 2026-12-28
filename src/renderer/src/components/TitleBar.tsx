import { useState, useEffect } from 'react';
import { getCurrentWindow } from '@tauri-apps/api/window';
import { invoke } from '@tauri-apps/api/core';
import { Minus, Square, X, ArrowUpCircle, CheckCircle2, RefreshCw, Globe } from 'lucide-react';
import { useTranslation } from '../lib/i18n';

interface UpdateInfo {
  currentVersion: string;
  latestVersion: string;
  hasUpdate: boolean;
  releaseUrl: string;
  releaseName?: string | null;
  error?: string | null;
}

export default function TitleBar() {
  const { t, language, setLanguage } = useTranslation();
  const [isMaximized, setIsMaximized] = useState(false);
  const [updateInfo, setUpdateInfo] = useState<UpdateInfo | null>(null);
  const [isCheckingUpdate, setIsCheckingUpdate] = useState(false);

  const checkUpdates = async () => {
    setIsCheckingUpdate(true);
    try {
      const info = await invoke<UpdateInfo>('check_for_updates');
      setUpdateInfo(info);
    } catch (error) {
      console.error('Update check failed:', error);
    } finally {
      setIsCheckingUpdate(false);
    }
  };

  const handleOpenRelease = async () => {
    if (!updateInfo?.releaseUrl) return;
    try {
      await invoke('open_release_url', { url: updateInfo.releaseUrl });
    } catch (error) {
      console.error('Failed to open release URL:', error);
    }
  };

  useEffect(() => {
    const appWindow = getCurrentWindow();
    
    const checkMaximized = async () => {
      try {
        const maximized = await appWindow.isMaximized();
        setIsMaximized(maximized);
      } catch (error) {
        console.error('Error checking maximized state:', error);
      }
    };
    
    checkMaximized();
    checkUpdates();

    const unlisten = appWindow.onResized(() => {
      checkMaximized();
    checkUpdates();
    });

    return () => {
      unlisten.then(fn => fn());
    };
  }, []);

  const handleMinimize = async () => {
    try {
      console.log('Minimize clicked');
      const appWindow = getCurrentWindow();
      console.log('Window object:', appWindow);
      await appWindow.minimize();
      console.log('Minimize successful');
    } catch (error) {
      console.error('Error minimizing:', error);
    }
  };

  const handleMaximize = async () => {
    try {
      console.log('Maximize clicked');
      const appWindow = getCurrentWindow();
      await appWindow.toggleMaximize();
      setIsMaximized(!isMaximized);
      console.log('Maximize successful');
    } catch (error) {
      console.error('Error maximizing:', error);
    }
  };

  const handleClose = async () => {
    try {
      console.log('Close clicked');
      const appWindow = getCurrentWindow();
      await appWindow.close();
      console.log('Close successful');
    } catch (error) {
      console.error('Error closing:', error);
    }
  };

  return (
    <div 
      className="h-8 bg-background flex items-center justify-between px-3 select-none"
    >
      {/* Logo ve Başlık - Drag Region */}
      <div className="flex items-center gap-2 text-sm text-gray-300" data-tauri-drag-region>
        <div className="w-5 h-5 bg-gradient-to-br from-blue-500 to-purple-600 rounded flex items-center justify-center text-white text-xs font-bold">
          D
        </div>
        <span className="font-medium">Discord Data Studio</span>
        <span className="text-xs text-gray-400 font-mono">
          v{updateInfo?.currentVersion ?? '1.8.0'} {t.versionSuffix}
        </span>
      </div>

      {/* Güncelleme & Dil Durumu - NO drag region */}
      <div className="flex items-center gap-1.5 ml-2">
        {updateInfo?.hasUpdate ? (
          <button
            type="button"
            onClick={handleOpenRelease}
            title={`${t.newVersionTooltip}: v${updateInfo.latestVersion}`}
            className="flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 hover:bg-emerald-500/30 transition-colors"
          >
            <ArrowUpCircle className="w-3 h-3" />
            <span>{t.newVersion}: v{updateInfo.latestVersion}</span>
          </button>
        ) : updateInfo && !updateInfo.error ? (
          <span
            title={`${t.upToDateTooltip} (v${updateInfo.latestVersion})`}
            className="flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] text-gray-400 bg-white/5 border border-white/10"
          >
            <CheckCircle2 className="w-3 h-3 text-emerald-400" />
            <span>{t.upToDate}</span>
          </span>
        ) : null}

        <button
          type="button"
          onClick={checkUpdates}
          disabled={isCheckingUpdate}
          title={t.checkUpdates}
          className="p-1 text-gray-400 hover:text-gray-200 transition-colors disabled:opacity-50"
          aria-label="Check for updates"
        >
          <RefreshCw className={`w-3 h-3 ${isCheckingUpdate ? 'animate-spin' : ''}`} />
        </button>

        <button
          type="button"
          onClick={() => setLanguage(language === 'tr' ? 'en' : 'tr')}
          title={t.languageLabel}
          className="flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium text-gray-300 bg-white/5 border border-white/10 hover:bg-white/10 transition-colors"
        >
          <Globe className="w-3 h-3" />
          <span>{language.toUpperCase()}</span>
        </button>
      </div>

      {/* Boşluk - Drag Region */}
      <div className="flex-1 h-full" data-tauri-drag-region />

      {/* Window Controls - NO drag region */}
      <div className="flex items-center">
        {/* Minimize */}
        <button
          type="button"
          onClick={handleMinimize}
          className="w-12 h-8 flex items-center justify-center text-gray-400 hover:text-gray-200 transition-colors"
          aria-label="Minimize"
        >
          <Minus className="w-4 h-4" />
        </button>

        {/* Maximize/Restore */}
        <button
          type="button"
          onClick={handleMaximize}
          className="w-12 h-8 flex items-center justify-center text-gray-400 hover:text-gray-200 transition-colors"
          aria-label={isMaximized ? "Restore" : "Maximize"}
        >
          <Square className="w-3.5 h-3.5" />
        </button>

        {/* Close */}
        <button
          type="button"
          onClick={handleClose}
          className="w-12 h-8 flex items-center justify-center text-gray-400 hover:text-red-400 transition-colors"
          aria-label="Close"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
