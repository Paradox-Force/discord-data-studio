import { useState, useEffect } from 'react';
import { getCurrentWindow } from '@tauri-apps/api/window';
import { Minus, Square, X } from 'lucide-react';

export default function TitleBar() {
  const [isMaximized, setIsMaximized] = useState(false);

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

    const unlisten = appWindow.onResized(() => {
      checkMaximized();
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
      <div className="flex items-center gap-2 text-sm text-gray-300 flex-1" data-tauri-drag-region>
        <div className="w-5 h-5 bg-gradient-to-br from-blue-500 to-purple-600 rounded flex items-center justify-center text-white text-xs font-bold">
          D
        </div>
        <span className="font-medium">Discord Data Studio</span>
      </div>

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
