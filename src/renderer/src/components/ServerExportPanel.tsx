import React, { useState, useEffect } from 'react'
import { useStore } from '../store/useStore'
import { 
  Server, 
  FolderOpen, 
  Download, 
  CheckCircle2, 
  XCircle, 
  Loader2,
  AlertCircle,
  FileText,
  Image,
  Video,
  Code,
  Link,
  Clock,
  Database,
  TrendingUp,
  Upload,
  ArrowRight
} from 'lucide-react'
import { cn } from '../lib/utils'
import ServerUploadModal from './ServerUploadModal'
import { useTranslation } from '../lib/i18n'

interface ExportProgress {
  stage: 'init' | 'channels' | 'messages' | 'media' | 'complete' | 'error'
  currentChannel?: string
  channelProgress: number
  totalChannels: number
  messageCount: number
  mediaCount: number
  codeBlockCount: number
  error?: string
  elapsedTime?: number
}

const ServerExportPanel: React.FC = () => {
  const { token } = useStore()
  const { t } = useTranslation()
  const [guildId, setGuildId] = useState('')
  const [outputPath, setOutputPath] = useState('')
  const [guildInfo, setGuildInfo] = useState<any>(null)
  const [isValidating, setIsValidating] = useState(false)
  const [isExporting, setIsExporting] = useState(false)
  const [progress, setProgress] = useState<ExportProgress | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false)

  const [options, setOptions] = useState({
    includeText: true,
    includeImages: true,
    includeVideos: true,
    includeCodeBlocks: true,
    includeLinkedMedia: true
  })

  useEffect(() => {
    const cleanup = window.api.onExportProgress((prog: ExportProgress) => {
      setProgress(prog)
      
      if (prog.stage === 'complete') {
        setIsExporting(false)
      } else if (prog.stage === 'error') {
        setIsExporting(false)
        setError(prog.error || 'Unknown error')
      }
    })

    return cleanup
  }, [])

  const handleValidateGuild = async () => {
    if (!guildId || !token) return

    setIsValidating(true)
    setError(null)
    setGuildInfo(null)

    try {
      const guild = await window.api.validateGuild(guildId, token)
      
      if (guild) {
        setGuildInfo(guild)
      } else {
        setError('Sunucu bulunamadı veya erişim yok')
      }
    } catch (err: any) {
      setError('Sunucu doğrulanamadı')
    } finally {
      setIsValidating(false)
    }
  }

  const handleSelectOutputPath = async () => {
    const path = await window.api.selectDirectory()
    if (path) {
      setOutputPath(path)
    }
  }

  const handleStartExport = async () => {
    if (!guildId || !token || !outputPath) return

    setIsExporting(true)
    setError(null)
    setProgress(null)

    try {
      const result = await window.api.startServerExport({
        guildId,
        token,
        outputPath,
        ...options
      })

      if (!result.success) {
        setError(result.error || 'Export failed')
        setIsExporting(false)
      }
    } catch (err: any) {
      setError(err.message || 'Export failed')
      setIsExporting(false)
    }
  }

  const handleAbort = () => {
    window.api.abortServerExport()
    setIsExporting(false)
    setProgress(null)
  }

  const formatTime = (ms: number) => {
    const minutes = Math.floor(ms / 60000)
    const seconds = Math.floor((ms % 60000) / 1000)
    return `${minutes}m ${seconds}s`
  }

  const getStageText = (stage: string) => {
    switch (stage) {
      case 'init': return t.stageInit
      case 'channels': return t.stageChannels
      case 'messages': return t.stageMessages
      case 'media': return t.stageMedia
      case 'complete': return t.stageComplete
      case 'error': return t.stageError
      default: return t.stageProcessing
    }
  }

  return (
    <div className="flex-1 flex items-center justify-center p-8 bg-gradient-to-br from-background via-background to-primary/5">
      <div className="w-full max-w-3xl space-y-6">
        {/* Header */}
        <div className="text-center space-y-2">
          <div className="flex justify-center gap-4">
            <div className="p-4 bg-primary/20 rounded-2xl ring-1 ring-primary/50">
              <Server className="w-12 h-12 text-primary" />
            </div>
          </div>
          <h1 className="text-4xl font-black gradient-text">Server Log Exporter</h1>
          <p className="text-muted-foreground">Sunucu mesajlarını ve medyaları yerel klasöre kaydet</p>
          
          {/* Upload Button */}
          <button
            onClick={() => setIsUploadModalOpen(true)}
            className="mt-4 px-6 py-3 bg-gradient-to-r from-purple-600 to-primary text-white rounded-xl font-bold hover:opacity-90 transition-all flex items-center justify-center gap-2 mx-auto"
          >
            <Upload className="w-5 h-5" />
            Sunucuya Yükle (Ters İşlem)
          </button>
        </div>

        {/* Main Card */}
        <div className="glass rounded-2xl border border-white/10 p-8 space-y-6">
          {/* Guild ID Input */}
          <div className="space-y-2">
            <label className="text-sm font-semibold flex items-center gap-2">
              <Server className="w-4 h-4" />
              Sunucu ID
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={guildId}
                onChange={(e) => setGuildId(e.target.value)}
                placeholder="123456789012345678"
                className="flex-1 px-4 py-2.5 bg-secondary border border-border rounded-xl focus:ring-2 focus:ring-primary outline-none transition-all"
                disabled={isExporting}
              />
              <button
                onClick={handleValidateGuild}
                disabled={!guildId || isValidating || isExporting}
                className="px-6 py-2.5 bg-primary/20 text-primary border border-primary/50 rounded-xl font-semibold hover:bg-primary/30 disabled:opacity-50 transition-all flex items-center gap-2"
              >
                {isValidating ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="w-4 h-4" />
                )}
                Doğrula
              </button>
            </div>
            {guildInfo && (
              <div className="p-3 bg-primary/10 border border-primary/30 rounded-lg flex items-center gap-3">
                <CheckCircle2 className="w-5 h-5 text-primary" />
                <div>
                  <p className="font-semibold text-sm">{guildInfo.name}</p>
                  <p className="text-xs text-muted-foreground">Server ID: {guildInfo.id}</p>
                </div>
              </div>
            )}
          </div>

          {/* Output Path */}
          <div className="space-y-2">
            <label className="text-sm font-semibold flex items-center gap-2">
              <FolderOpen className="w-4 h-4" />
              Export Klasörü
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={outputPath}
                readOnly
                placeholder="Klasör seçilmedi..."
                className="flex-1 px-4 py-2.5 bg-secondary border border-border rounded-xl outline-none"
              />
              <button
                onClick={handleSelectOutputPath}
                disabled={isExporting}
                className="px-6 py-2.5 bg-secondary border border-border rounded-xl font-semibold hover:bg-secondary/80 disabled:opacity-50 transition-all"
              >
                Seç
              </button>
            </div>
          </div>

          {/* Options */}
          <div className="space-y-3">
            <label className="text-sm font-semibold">Export Seçenekleri</label>
            <div className="grid grid-cols-2 gap-3">
              <label className="flex items-center gap-3 p-3 bg-secondary/50 border border-border rounded-xl hover:bg-secondary/70 cursor-pointer transition-all">
                <input
                  type="checkbox"
                  checked={options.includeText}
                  onChange={(e) => setOptions({ ...options, includeText: e.target.checked })}
                  disabled={isExporting}
                  className="w-4 h-4 accent-primary"
                />
                <FileText className="w-5 h-5 text-primary" />
                <span className="text-sm font-medium">Text mesajları (.txt)</span>
              </label>

              <label className="flex items-center gap-3 p-3 bg-secondary/50 border border-border rounded-xl hover:bg-secondary/70 cursor-pointer transition-all">
                <input
                  type="checkbox"
                  checked={options.includeImages}
                  onChange={(e) => setOptions({ ...options, includeImages: e.target.checked })}
                  disabled={isExporting}
                  className="w-4 h-4 accent-primary"
                />
                <Image className="w-5 h-5 text-primary" />
                <span className="text-sm font-medium">Resimler</span>
              </label>

              <label className="flex items-center gap-3 p-3 bg-secondary/50 border border-border rounded-xl hover:bg-secondary/70 cursor-pointer transition-all">
                <input
                  type="checkbox"
                  checked={options.includeVideos}
                  onChange={(e) => setOptions({ ...options, includeVideos: e.target.checked })}
                  disabled={isExporting}
                  className="w-4 h-4 accent-primary"
                />
                <Video className="w-5 h-5 text-primary" />
                <span className="text-sm font-medium">Videolar</span>
              </label>

              <label className="flex items-center gap-3 p-3 bg-secondary/50 border border-border rounded-xl hover:bg-secondary/70 cursor-pointer transition-all">
                <input
                  type="checkbox"
                  checked={options.includeCodeBlocks}
                  onChange={(e) => setOptions({ ...options, includeCodeBlocks: e.target.checked })}
                  disabled={isExporting}
                  className="w-4 h-4 accent-primary"
                />
                <Code className="w-5 h-5 text-primary" />
                <span className="text-sm font-medium">Code block'lar</span>
              </label>

              <label className="flex items-center gap-3 p-3 bg-secondary/50 border border-border rounded-xl hover:bg-secondary/70 cursor-pointer transition-all col-span-2">
                <input
                  type="checkbox"
                  checked={options.includeLinkedMedia}
                  onChange={(e) => setOptions({ ...options, includeLinkedMedia: e.target.checked })}
                  disabled={isExporting}
                  className="w-4 h-4 accent-primary"
                />
                <Link className="w-5 h-5 text-primary" />
                <span className="text-sm font-medium">Bağlantı olarak paylaşılan medyalar</span>
              </label>
            </div>
          </div>

          {/* Error Display */}
          {error && (
            <div className="p-4 bg-destructive/10 border border-destructive/30 rounded-xl flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-destructive shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-sm text-destructive">Hata</p>
                <p className="text-xs text-muted-foreground">{error}</p>
              </div>
            </div>
          )}

          {/* Action Buttons */}
          {!isExporting && !progress ? (
            <button
              onClick={handleStartExport}
              disabled={!guildId || !outputPath || !guildInfo || isExporting}
              className="w-full py-3 bg-primary text-primary-foreground rounded-xl font-bold text-lg hover:opacity-90 disabled:opacity-50 transition-all flex items-center justify-center gap-2"
            >
              <Download className="w-5 h-5" />
              Export Başlat
            </button>
          ) : null}

          {/* Progress Display */}
          {progress && (
            <div className="space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-500">
              <div className="p-6 bg-gradient-to-br from-primary/10 to-purple-500/10 border border-primary/30 rounded-xl space-y-4">
                {/* Stage */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    {progress.stage === 'complete' ? (
                      <CheckCircle2 className="w-6 h-6 text-green-500" />
                    ) : progress.stage === 'error' ? (
                      <XCircle className="w-6 h-6 text-destructive" />
                    ) : (
                      <Loader2 className="w-6 h-6 text-primary animate-spin" />
                    )}
                    <div>
                      <p className="font-bold text-lg">{getStageText(progress.stage)}</p>
                      {progress.currentChannel && (
                        <p className="text-sm text-muted-foreground">#{progress.currentChannel}</p>
                      )}
                    </div>
                  </div>
                  {progress.elapsedTime && (
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Clock className="w-4 h-4" />
                      <span className="text-sm font-mono">{formatTime(progress.elapsedTime)}</span>
                    </div>
                  )}
                </div>

                {/* Progress Bar */}
                {progress.stage !== 'complete' && progress.stage !== 'error' && (
                  <div className="space-y-2">
                    <div className="flex justify-between text-xs text-muted-foreground">
                      <span>Kanallar</span>
                      <span>{Math.round(progress.channelProgress)}%</span>
                    </div>
                    <div className="h-2 bg-secondary rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-gradient-to-r from-primary to-purple-500 transition-all duration-300"
                        style={{ width: `${progress.channelProgress}%` }}
                      />
                    </div>
                  </div>
                )}

                {/* Statistics */}
                <div className="grid grid-cols-3 gap-3">
                  <div className="p-3 bg-background/50 rounded-lg">
                    <div className="flex items-center gap-2 text-muted-foreground mb-1">
                      <Database className="w-4 h-4" />
                      <span className="text-xs">Mesajlar</span>
                    </div>
                    <p className="text-2xl font-bold">{progress.messageCount.toLocaleString()}</p>
                  </div>

                  <div className="p-3 bg-background/50 rounded-lg">
                    <div className="flex items-center gap-2 text-muted-foreground mb-1">
                      <Image className="w-4 h-4" />
                      <span className="text-xs">Medya</span>
                    </div>
                    <p className="text-2xl font-bold">{progress.mediaCount}</p>
                  </div>

                  <div className="p-3 bg-background/50 rounded-lg">
                    <div className="flex items-center gap-2 text-muted-foreground mb-1">
                      <Code className="w-4 h-4" />
                      <span className="text-xs">Code</span>
                    </div>
                    <p className="text-2xl font-bold">{progress.codeBlockCount}</p>
                  </div>
                </div>

                {/* Channels Info */}
                {progress.totalChannels > 0 && (
                  <div className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <TrendingUp className="w-4 h-4" />
                      <span>Kanallar işleniyor</span>
                    </div>
                    <span className="font-bold">
                      {Math.floor((progress.channelProgress / 100) * progress.totalChannels)} / {progress.totalChannels}
                    </span>
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              {progress.stage === 'complete' ? (
                <button
                  onClick={() => {
                    setProgress(null)
                    setGuildId('')
                    setGuildInfo(null)
                  }}
                  className="w-full py-3 bg-green-600 text-white rounded-xl font-bold hover:bg-green-700 transition-all flex items-center justify-center gap-2"
                >
                  <CheckCircle2 className="w-5 h-5" />
                  Yeni Export Başlat
                </button>
              ) : progress.stage !== 'error' ? (
                <button
                  onClick={handleAbort}
                  className="w-full py-3 bg-destructive text-destructive-foreground rounded-xl font-bold hover:opacity-90 transition-all flex items-center justify-center gap-2"
                >
                  <XCircle className="w-5 h-5" />
                  İptal Et
                </button>
              ) : (
                <button
                  onClick={() => {
                    setProgress(null)
                    setError(null)
                  }}
                  className="w-full py-3 bg-secondary text-foreground rounded-xl font-bold hover:bg-secondary/80 transition-all"
                >
                  Tekrar Dene
                </button>
              )}
            </div>
          )}
        </div>

        {/* Info Card */}
        <div className="p-4 bg-primary/5 border border-primary/20 rounded-xl">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-primary shrink-0 mt-0.5" />
            <div className="space-y-1 text-sm text-muted-foreground">
              <p className="font-semibold text-foreground">Export Hakkında</p>
              <ul className="space-y-1 list-disc list-inside text-xs">
                <li>Tüm text kanalları otomatik olarak taranır</li>
                <li>Her kanal için ayrı klasör oluşturulur</li>
                <li>Mesajlar zaman damgalı olarak kaydedilir</li>
                <li>Rate limit koruması otomatik olarak çalışır</li>
                <li>Export işlemi uzun sürebilir (büyük sunucular için)</li>
              </ul>
            </div>
          </div>
        </div>
      </div>

      {/* Upload Modal */}
      <ServerUploadModal 
        isOpen={isUploadModalOpen}
        onClose={() => setIsUploadModalOpen(false)}
      />
    </div>
  )
}

export default ServerExportPanel
