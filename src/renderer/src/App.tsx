import React, { useState, useEffect } from 'react'
import { useStore } from './store/useStore'
import { discordApi } from './services/discordApi'
import { initTauriBridge } from './lib/tauri-bridge'
import TitleBar from './components/TitleBar'
import SplashScreen from './components/SplashScreen'
import Sidebar from './components/Sidebar'
import MessageViewer from './components/MessageViewer'
import FilterPanel from './components/FilterPanel'
import { AlertTriangle, Lock, LogOut, Loader2 } from 'lucide-react'
import { cn } from './lib/utils'

// Lazy load heavy components
const DeletedMessagesModal = React.lazy(() => import('./components/DeletedMessagesModal'))
const SettingsModal = React.lazy(() => import('./components/SettingsModal'))
const UserTrackingPanel = React.lazy(() => import('./components/UserTrackingPanel'))
const ServerExportPanel = React.lazy(() => import('./components/ServerExportPanel'))

const App: React.FC = () => {
  const { token, setToken, setChannels, setError, error, reset, isArchiveView, selectedChannelId, view, setView } = useStore()
  const [inputToken, setInputToken] = useState('')
  const [isVerifying, setIsVerifying] = useState(false)
  const [isLoadingChannels, setIsLoadingChannels] = useState(false)
  const [showSplash, setShowSplash] = useState(true)

  // Initialize Tauri bridge on mount
  useEffect(() => {
    initTauriBridge()
  }, [])

  const handleLogin = async () => {
    if (!inputToken) return
    setIsVerifying(true)
    setError(null)
    try {
      const user = await discordApi.getUserMe(inputToken)
      console.log('Login successful:', user.username)
      
      const { setToken, setChannels, setCurrentUserId } = useStore.getState()
      setToken(inputToken)
      setCurrentUserId(user.id)
      
      // Save user ID to config and start Watcher only if opt-in enabled
      try {
        await window.api.updateConfig({ lastUserId: user.id, discordToken: inputToken })
        const cfg = await window.api.getConfig()
        if (cfg?.trackDeletedMessages) {
          console.log('Starting Discord Watcher...')
          window.api.startWatcher(inputToken)
        }
      } catch (cfgErr) {
        console.warn('Failed to initialize config/watcher:', cfgErr)
      }
      
      // Load channels in background (don't block UI)
      setIsVerifying(false)
      setIsLoadingChannels(true)
      
      // Use setTimeout to allow UI to render first
      setTimeout(async () => {
        try {
          const channels = await discordApi.getChannels(inputToken)
          setChannels(channels)
        } catch (err: any) {
          console.error('Failed to load channels:', err)
          if (!inputToken.startsWith('Bot ')) {
            setError('Failed to load channels')
          } else {
            setChannels([])
          }
        } finally {
          setIsLoadingChannels(false)
        }
      }, 100)
      
    } catch (err: any) {
      setError(err.response?.status === 401 ? 'Invalid Discord Token' : 'Failed to connect to Discord')
      setIsVerifying(false)
    }
  }

  // Show splash screen first
  if (showSplash) {
    return <SplashScreen onComplete={() => setShowSplash(false)} />
  }

  if (!token) {
    return (
      <div className="flex flex-col h-screen bg-background">
        <TitleBar />
        <div className="flex flex-col items-center justify-center flex-1 p-4">
          <div className="w-full max-w-md space-y-8 p-10 rounded-lg border border-border shadow-lg">
            <div className="text-center space-y-3">
              <div className="flex justify-center">
                <div className="p-4 bg-primary/10 rounded-xl">
                  <Lock className="w-10 h-10 text-primary" />
                </div>
              </div>
              <h1 className="text-3xl font-bold">Discord Manager</h1>
              <p className="text-muted-foreground text-sm">Professional Message Studio</p>
            </div>

            <div className="space-y-4">
              <div className="p-4 bg-destructive/10 border border-destructive/20 rounded-lg space-y-2">
                <div className="flex items-center gap-2 text-destructive font-semibold text-sm">
                  <AlertTriangle className="w-4 h-4" />
                  <span>Account Risk Warning</span>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Using a self-bot or manual token authentication is against Discord's Terms of Service. 
                  Use this tool responsibly. We do not store your token permanently.
                </p>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Discord Token</label>
                <input
                  type="password"
                  value={inputToken}
                  onChange={(e) => setInputToken(e.target.value)}
                  placeholder="Bot xxxxx... veya kullanıcı token'ı"
                  className="w-full px-4 py-2 bg-secondary border border-border rounded-md focus:ring-2 focus:ring-primary outline-none transition-colors"
                />
                <p className="text-[11px] text-muted-foreground">
                  Sunucu dışa/içe aktarma için resmi <code className="text-foreground">Bot &lt;token&gt;</code> kullanmanız önerilir (token sıfırlanmaz).
                </p>
              </div>

              {error && <p className="text-destructive text-xs text-center">{error}</p>}

              <button
                onClick={handleLogin}
                disabled={isVerifying || !inputToken}
                className="w-full py-2 bg-primary text-primary-foreground rounded-md font-semibold hover:opacity-90 disabled:opacity-50 transition-opacity"
              >
                {isVerifying ? 'Verifying...' : 'Access My Data'}
              </button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // Render based on view
  const renderMainContent = () => {
    if (view === 'settings') {
      return (
        <div className="flex-1 flex items-center justify-center">
          <React.Suspense fallback={
            <div className="flex flex-col items-center gap-4">
              <Loader2 className="w-12 h-12 text-primary animate-spin" />
              <p className="text-muted-foreground">Ayarlar yükleniyor...</p>
            </div>
          }>
            <SettingsModal isOpen={true} onClose={() => setView('messages')} />
          </React.Suspense>
        </div>
      )
    }

    if (view === 'userTracking') {
      return (
        <React.Suspense fallback={
          <div className="flex-1 flex items-center justify-center">
            <div className="flex flex-col items-center gap-4">
              <Loader2 className="w-12 h-12 text-primary animate-spin" />
              <p className="text-muted-foreground">Kullanıcı izleme paneli yükleniyor...</p>
            </div>
          </div>
        }>
          <UserTrackingPanel />
        </React.Suspense>
      )
    }

    if (view === 'serverExport') {
      return (
        <React.Suspense fallback={
          <div className="flex-1 flex items-center justify-center">
            <div className="flex flex-col items-center gap-4">
              <Loader2 className="w-12 h-12 text-primary animate-spin" />
              <p className="text-muted-foreground">Server Export yükleniyor...</p>
            </div>
          </div>
        }>
          <ServerExportPanel />
        </React.Suspense>
      )
    }

    // Default: messages view
    return (
      <>
        <main className="flex-1 flex flex-col border-r border-border min-w-0">
          <header className="h-14 border-b border-border flex items-center justify-between px-6 bg-card/50 backdrop-blur-md">
            <div className="flex items-center gap-3">
              <h2 className="font-semibold truncate">Messages</h2>
              {isArchiveView && (
                <span className="px-2 py-0.5 bg-purple-500/10 text-purple-400 text-[10px] font-bold rounded border border-purple-500/20 uppercase tracking-widest">
                  Archive Mode
                </span>
              )}
              {!isArchiveView && selectedChannelId?.toString().startsWith('ghost_') && (
                <span className="px-2 py-0.5 bg-purple-500/10 text-purple-400 text-[10px] font-bold rounded border border-purple-500/20 uppercase tracking-widest flex items-center gap-1">
                  👻 Ghost Mode - Discord'da Gözükmüyor
                </span>
              )}
              {!isArchiveView && selectedChannelId && !selectedChannelId.toString().startsWith('ghost_') && (
                <span className="px-2 py-0.5 bg-primary/10 text-primary text-[10px] font-bold rounded border border-primary/20 uppercase tracking-widest flex items-center gap-1">
                  <div className="w-1 h-1 bg-primary rounded-full animate-pulse" />
                  Live Index
                </span>
              )}
            </div>
            <button 
              onClick={reset}
              className="p-2 hover:bg-secondary rounded-full transition-colors text-muted-foreground hover:text-foreground"
              title="Logout"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </header>
          <div className="flex-1 overflow-hidden">
            <MessageViewer />
          </div>
        </main>
        <FilterPanel />
      </>
    )
  }

  return (
    <div className="flex flex-col h-screen bg-background overflow-hidden">
      <TitleBar />
      <div className="flex flex-1 overflow-hidden">
        <Sidebar />
        {renderMainContent()}
        <React.Suspense fallback={null}>
          <DeletedMessagesModal />
        </React.Suspense>
      </div>
    </div>
  )
}

export default App
