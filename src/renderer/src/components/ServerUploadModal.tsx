import React, { useState, useEffect } from 'react'
import { useStore } from '../store/useStore'
import { 
  X, 
  Upload, 
  FolderOpen, 
  Server, 
  CheckCircle2, 
  Loader2, 
  XCircle,
  AlertCircle,
  Clock,
  Database,
  Image,
  Code
} from 'lucide-react'

interface UploadProgress {
  stage: 'init' | 'categories' | 'channels' | 'uploading' | 'complete' | 'error'
  currentFolder?: string
  folderProgress: number
  totalFolders: number
  uploadedMessages: number
  uploadedMedia: number
  uploadedCodeBlocks: number
  error?: string
  elapsedTime?: number
}

interface ServerUploadModalProps {
  isOpen: boolean
  onClose: () => void
}

const ServerUploadModal: React.FC<ServerUploadModalProps> = ({ isOpen, onClose }) => {
  const { token } = useStore()
  const [guildId, setGuildId] = useState('')
  const [importPath, setImportPath] = useState('')
  const [baseName, setBaseName] = useState('')
  const [guildInfo, setGuildInfo] = useState<any>(null)
  const [isValidating, setIsValidating] = useState(false)
  const [isUploading, setIsUploading] = useState(false)
  const [progress, setProgress] = useState<UploadProgress | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const cleanup = window.api.onUploadProgress((prog: UploadProgress) => {
      setProgress(prog)
      
      if (prog.stage === 'complete') {
        setIsUploading(false)
      } else if (prog.stage === 'error') {
        setIsUploading(false)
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

  const handleSelectImportPath = async () => {
    const path = await window.api.selectDirectory()
    if (path) {
      setImportPath(path)
    }
  }

  const handleStartUpload = async () => {
    if (!guildId || !token || !importPath || !baseName) return

    setIsUploading(true)
    setError(null)
    setProgress(null)

    try {
      const result = await window.api.startServerUpload({
        guildId,
        token,
        importPath,
        baseName
      })

      if (!result.success) {
        setError(result.error || 'Upload failed')
        setIsUploading(false)
      }
    } catch (err: any) {
      setError(err.message || 'Upload failed')
      setIsUploading(false)
    }
  }

  const handleAbort = () => {
    window.api.abortServerUpload()
    setIsUploading(false)
    setProgress(null)
  }

  const formatTime = (ms: number) => {
    const minutes = Math.floor(ms / 60000)
    const seconds = Math.floor((ms % 60000) / 1000)
    return `${minutes}m ${seconds}s`
  }

  const getStageText = (stage: string) => {
    switch (stage) {
      case 'init': return 'Başlatılıyor...'
      case 'categories': return 'Kategoriler oluşturuluyor...'
      case 'channels': return 'Kanallar oluşturuluyor...'
      case 'uploading': return 'İçerik yükleniyor...'
      case 'complete': return 'Tamamlandı!'
      case 'error': return 'Hata oluştu'
      default: return 'İşleniyor...'
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm animate-in fade-in duration-300">
      <div className="w-full max-w-2xl glass rounded-2xl border border-white/10 p-8 space-y-6 animate-in slide-in-from-bottom-4 duration-500 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-primary/20 rounded-xl">
              <Upload className="w-6 h-6 text-primary" />
            </div>
            <div>
              <h2 className="text-2xl font-bold">Sunucuya Yükle</h2>
              <p className="text-sm text-muted-foreground">Export klasörünü Discord sunucusuna yükle</p>
            </div>
          </div>
          <button
            onClick={onClose}
            disabled={isUploading}
            className="p-2 hover:bg-secondary rounded-lg transition-colors disabled:opacity-50"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Guild ID */}
        <div className="space-y-2">
          <label className="text-sm font-semibold flex items-center gap-2">
            <Server className="w-4 h-4" />
            Hedef Sunucu ID
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={guildId}
              onChange={(e) => setGuildId(e.target.value)}
              placeholder="123456789012345678"
              className="flex-1 px-4 py-2.5 bg-secondary border border-border rounded-xl focus:ring-2 focus:ring-primary outline-none transition-all"
              disabled={isUploading}
            />
            <button
              onClick={handleValidateGuild}
              disabled={!guildId || isValidating || isUploading}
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

        {/* Import Path */}
        <div className="space-y-2">
          <label className="text-sm font-semibold flex items-center gap-2">
            <FolderOpen className="w-4 h-4" />
            Import Klasörü (Export edilen klasör)
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={importPath}
              readOnly
              placeholder="Klasör seçilmedi..."
              className="flex-1 px-4 py-2.5 bg-secondary border border-border rounded-xl outline-none"
            />
            <button
              onClick={handleSelectImportPath}
              disabled={isUploading}
              className="px-6 py-2.5 bg-secondary border border-border rounded-xl font-semibold hover:bg-secondary/80 disabled:opacity-50 transition-all"
            >
              Seç
            </button>
          </div>
        </div>

        {/* Base Name */}
        <div className="space-y-2">
          <label className="text-sm font-semibold">Kategori/Kanal İsim Başlangıcı</label>
          <input
            type="text"
            value={baseName}
            onChange={(e) => setBaseName(e.target.value)}
            placeholder="örn: dehsxt, myserver, backup"
            className="w-full px-4 py-2.5 bg-secondary border border-border rounded-xl focus:ring-2 focus:ring-primary outline-none transition-all"
            disabled={isUploading}
          />
          <p className="text-xs text-muted-foreground">
            Kategoriler: {baseName || 'isim'}-1, {baseName || 'isim'}-2, ...
          </p>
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
                    {progress.currentFolder && (
                      <p className="text-sm text-muted-foreground">Klasör: {progress.currentFolder}</p>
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
                    <span>Klasörler</span>
                    <span>{Math.round(progress.folderProgress)}%</span>
                  </div>
                  <div className="h-2 bg-secondary rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-gradient-to-r from-primary to-purple-500 transition-all duration-300"
                      style={{ width: `${progress.folderProgress}%` }}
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
                  <p className="text-2xl font-bold">{progress.uploadedMessages.toLocaleString()}</p>
                </div>

                <div className="p-3 bg-background/50 rounded-lg">
                  <div className="flex items-center gap-2 text-muted-foreground mb-1">
                    <Image className="w-4 h-4" />
                    <span className="text-xs">Medya</span>
                  </div>
                  <p className="text-2xl font-bold">{progress.uploadedMedia}</p>
                </div>

                <div className="p-3 bg-background/50 rounded-lg">
                  <div className="flex items-center gap-2 text-muted-foreground mb-1">
                    <Code className="w-4 h-4" />
                    <span className="text-xs">Code</span>
                  </div>
                  <p className="text-2xl font-bold">{progress.uploadedCodeBlocks}</p>
                </div>
              </div>

              {/* Folders Info */}
              {progress.totalFolders > 0 && (
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Klasörler</span>
                  <span className="font-bold">
                    {Math.floor((progress.folderProgress / 100) * progress.totalFolders)} / {progress.totalFolders}
                  </span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Action Buttons */}
        {!isUploading && !progress ? (
          <button
            onClick={handleStartUpload}
            disabled={!guildId || !importPath || !baseName || !guildInfo || isUploading}
            className="w-full py-3 bg-primary text-primary-foreground rounded-xl font-bold text-lg hover:opacity-90 disabled:opacity-50 transition-all flex items-center justify-center gap-2"
          >
            <Upload className="w-5 h-5" />
            Sunucuya Yükle
          </button>
        ) : progress?.stage === 'complete' ? (
          <button
            onClick={() => {
              setProgress(null)
              setGuildId('')
              setGuildInfo(null)
              setImportPath('')
              setBaseName('')
              onClose()
            }}
            className="w-full py-3 bg-green-600 text-white rounded-xl font-bold hover:bg-green-700 transition-all flex items-center justify-center gap-2"
          >
            <CheckCircle2 className="w-5 h-5" />
            Kapat
          </button>
        ) : progress?.stage === 'error' ? (
          <button
            onClick={() => {
              setProgress(null)
              setError(null)
            }}
            className="w-full py-3 bg-secondary text-foreground rounded-xl font-bold hover:bg-secondary/80 transition-all"
          >
            Tekrar Dene
          </button>
        ) : isUploading ? (
          <button
            onClick={handleAbort}
            className="w-full py-3 bg-destructive text-destructive-foreground rounded-xl font-bold hover:opacity-90 transition-all flex items-center justify-center gap-2"
          >
            <XCircle className="w-5 h-5" />
            İptal Et
          </button>
        ) : null}

        {/* Info */}
        <div className="p-4 bg-primary/5 border border-primary/20 rounded-xl">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-primary shrink-0 mt-0.5" />
            <div className="space-y-1 text-sm text-muted-foreground">
              <p className="font-semibold text-foreground">Önemli Bilgiler</p>
              <ul className="space-y-1 list-disc list-inside text-xs">
                <li>Her 12 klasör için 1 kategori oluşturulur</li>
                <li>Tüm klasörler kanal olarak eklenir (en altta)</li>
                <li>Text, medya ve code block'lar yüklenir</li>
                <li>Rate limit koruması otomatik çalışır</li>
                <li>Büyük dosyalar (&gt;25MB) atlanır</li>
                <li>İşlem uzun sürebilir - sabırlı olun!</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default ServerUploadModal
