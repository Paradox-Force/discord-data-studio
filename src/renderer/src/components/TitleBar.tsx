import { useState, useEffect } from 'react';
import { getCurrentWindow } from '@tauri-apps/api/window';
import { Minus, Square, X } from 'lucide-react';

export default function TitleBar() {
  const [isMaximized, setIsMaximized] = useState(false);

  useEffect(() => {
    const appWindow = getCurrentWindow();
    
    const checkMaximized = async () => {
      const maximized = await appWindow.isMaximized();
      setIsMaximized(maximized);
    };
    
    checkMaximized();

    const unlisten = appWindow.onResized(() => {
      checkMaximized();
    });

    return () => {
      unlisten.then(fn => fn());
    };
  }, []);

  const handleMinimize = async () => {
    const appWindow = getCurrentWindow();
    await appWindow.minimize();
  };

  const handleMaximize = async () => {
    const appWindow = getCurrentWindow();
    await appWindow.toggleMaximize();
    setIsMaximized(!isMaximized);
  };

  const handleClose = async () => {
    const appWindow = getCurrentWindow();
    await appWindow.close();
  };

  return (
    <div 
      data-tauri-drag-region
      className="h-8 bg-background flex items-center justify-between px-3 select-none"
    >
      {/* Logo ve Başlık */}
      <div className="flex items-center gap-2 text-sm text-gray-300" data-tauri-drag-region>
        <div className="w-5 h-5 bg-gradient-to-br from-blue-500 to-purple-600 rounded flex items-center justify-center text-white text-xs font-bold">
          D
        </div>
        <span className="font-medium">Discord Data Studio</span>
      </div>

      {/* Window Controls - Minimal Dark Style */}
      <div className="flex items-center">
        {/* Minimize */}
        <button
          onClick={handleMinimize}
          className="w-12 h-8 flex items-center justify-center text-gray-400 hover:text-gray-200 transition-colors"
          aria-label="Minimize"
        >
          <Minus className="w-4 h-4" />
        </button>

        {/* Maximize/Restore */}
        <button
          onClick={handleMaximize}
          className="w-12 h-8 flex items-center justify-center text-gray-400 hover:text-gray-200 transition-colors"
          aria-label={isMaximized ? "Restore" : "Maximize"}
        >
          <Square className="w-3.5 h-3.5" />
        </button>

        {/* Close */}
        <button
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
