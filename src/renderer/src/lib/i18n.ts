import { useStore } from '../store/useStore'

export type Language = 'tr' | 'en'

export const translations = {
  tr: {
    // TitleBar & Updater
    versionSuffix: 'sürümü',
    newVersion: 'Yeni Sürüm',
    newVersionTooltip: "GitHub'da yeni sürüm mevcut",
    upToDate: 'Güncel',
    upToDateTooltip: 'En güncel sürümü kullanıyorsunuz',
    checkUpdates: 'Güncellemeleri kontrol et',

    // Login / App
    appTitle: 'Discord Manager',
    appSubtitle: 'Profesyonel Mesaj Stüdyosu',
    accountRiskTitle: 'Hesap Riski Uyarısı',
    accountRiskDesc:
      "Self-bot veya manuel token kullanımı Discord'un Kullanım Şartlarına aykırıdır. Bu aracı sorumluluk size ait olacak şekilde kullanın. Token'ınız kalıcı olarak saklanmaz.",
    discordTokenLabel: 'Discord Token',
    tokenPlaceholder: "Bot xxxxx... veya kullanıcı token'ı",
    botTokenHint: 'Sunucu dışa/içe aktarma için resmi Bot <token> kullanmanız önerilir (token sıfırlanmaz).',
    verifying: 'Doğrulanıyor...',
    accessMyData: 'Verilerime Eriş',
    invalidToken: 'Geçersiz Discord Token',
    connectFailed: "Discord'a bağlanılamadı",
    channelsLoadFailed: 'Kanallar yüklenemedi',
    loadingSettings: 'Ayarlar yükleniyor...',
    loadingUserTracking: 'Kullanıcı İzleme yükleniyor...',
    loadingServerExport: 'Sunucu Dışa Aktarma yükleniyor...',
    loadingDeletedVault: 'Silinen Mesajlar yükleniyor...',
    selectConversation: 'Başlamak için bir sohbet seçin',
    logout: 'Çıkış Yap',

    // Sidebar
    conversations: 'Sohbetler',
    deletedVault: 'Silinenler Kasası',
    userTracking: 'Kullanıcı İzleme',
    serverExport: 'Sunucu Dışa Aktarma',
    settings: 'Ayarlar',
    searchDms: 'DM ara...',
    stealthIndexer: 'Gizli Kanal İndeksleyici',
    targetUserId: 'Hedef Kullanıcı ID (İsteğe Bağlı)',
    ghostMode: '👻 Gizli Mod',
    ghostModeDesc: "(DM'de gözükmesin)",
    targetChannelId: 'Hedef Kanal ID',
    fetch: 'Getir',
    loadingChannels: 'Kanallar yükleniyor...',
    mayTakeSeconds: 'Bu birkaç saniye sürebilir',
    noConversations: 'Sohbet bulunmuyor',
    noConversationsFound: 'Sohbet bulunamadı',
    openDevTools: 'DevTools Aç',

    // Settings
    settingsTitle: 'Ayarlar',
    generalSettings: 'Genel Ayarlar',
    loading: 'Yükleniyor...',
    trackDeletedMessages: 'Silinen Mesajları İzle',
    trackDeletedDesc: 'Kapalı olduğunda silinen mesajlar kaydedilmez',
    languageLabel: 'Dil / Language',
    languageDesc: 'Uygulama arayüz dilini seçin',
    settingsInfo:
      'Ayarlar değişiklikleri hemen uygulanır. Kullanıcı izleme ayarları için "Kullanıcı İzleme" panelini kullanın.',
    cancel: 'İptal',
    save: 'Kaydet',

    // Server Export
    serverExportTitle: 'Sunucu Dışa Aktarma',
    serverExportSubtitle: 'Discord sunucusunu tamamen yedekleyin',
    guildIdLabel: 'Sunucu (Guild) ID',
    validate: 'Doğrula',
    outputFolderLabel: 'Çıktı Klasörü',
    selectFolder: 'Klasör Seç',
    startExport: 'Dışa Aktarmayı Başlat',
    abortExport: 'İptal Et',
    uploadToServer: 'Sunucuya Yükle',
    stageInit: 'Başlatılıyor...',
    stageChannels: 'Kanallar alınıyor...',
    stageMessages: 'Mesajlar indiriliyor...',
    stageMedia: 'Medya dosyaları indiriliyor...',
    stageComplete: 'Tamamlandı!',
    stageError: 'Hata oluştu',
    stageProcessing: 'İşleniyor...',
  },
  en: {
    // TitleBar & Updater
    versionSuffix: 'version',
    newVersion: 'New Release',
    newVersionTooltip: 'A new release is available on GitHub',
    upToDate: 'Up to date',
    upToDateTooltip: 'You are using the latest version',
    checkUpdates: 'Check for updates',

    // Login / App
    appTitle: 'Discord Manager',
    appSubtitle: 'Professional Message Studio',
    accountRiskTitle: 'Account Risk Warning',
    accountRiskDesc:
      "Using a self-bot or manual token authentication is against Discord's Terms of Service. Use this tool responsibly. We do not store your token permanently.",
    discordTokenLabel: 'Discord Token',
    tokenPlaceholder: 'Bot xxxxx... or user token',
    botTokenHint: 'For server export/import, official Bot <token> is recommended (prevents token resets).',
    verifying: 'Verifying...',
    accessMyData: 'Access My Data',
    invalidToken: 'Invalid Discord Token',
    connectFailed: 'Failed to connect to Discord',
    channelsLoadFailed: 'Failed to load channels',
    loadingSettings: 'Loading settings...',
    loadingUserTracking: 'Loading User Tracking...',
    loadingServerExport: 'Loading Server Exporter...',
    loadingDeletedVault: 'Loading Deleted Vault...',
    selectConversation: 'Select a conversation to start',
    logout: 'Logout',

    // Sidebar
    conversations: 'Conversations',
    deletedVault: 'Deleted Vault',
    userTracking: 'User Tracking',
    serverExport: 'Server Export',
    settings: 'Settings',
    searchDms: 'Search DMs...',
    stealthIndexer: 'Stealth Channel Indexer',
    targetUserId: 'Target User ID (Optional)',
    ghostMode: '👻 Ghost Mode',
    ghostModeDesc: '(Hidden in DM)',
    targetChannelId: 'Target Channel ID',
    fetch: 'Fetch',
    loadingChannels: 'Loading channels...',
    mayTakeSeconds: 'This may take a few seconds',
    noConversations: 'No conversations available',
    noConversationsFound: 'No conversations found',
    openDevTools: 'Open DevTools',

    // Settings
    settingsTitle: 'Settings',
    generalSettings: 'General Settings',
    loading: 'Loading...',
    trackDeletedMessages: 'Track Deleted Messages',
    trackDeletedDesc: 'When disabled, deleted messages are not recorded',
    languageLabel: 'Language / Dil',
    languageDesc: 'Choose the application interface language',
    settingsInfo:
      'Settings take effect immediately. Use the "User Tracking" panel for user tracking preferences.',
    cancel: 'Cancel',
    save: 'Save',

    // Server Export
    serverExportTitle: 'Server Exporter',
    serverExportSubtitle: 'Back up an entire Discord server',
    guildIdLabel: 'Server (Guild) ID',
    validate: 'Validate',
    outputFolderLabel: 'Output Folder',
    selectFolder: 'Select Folder',
    startExport: 'Start Export',
    abortExport: 'Abort',
    uploadToServer: 'Upload to Server',
    stageInit: 'Initializing...',
    stageChannels: 'Fetching channels...',
    stageMessages: 'Downloading messages...',
    stageMedia: 'Downloading media files...',
    stageComplete: 'Completed!',
    stageError: 'An error occurred',
    stageProcessing: 'Processing...',
  },
} as const

export function useTranslation() {
  const { language, setLanguage } = useStore()
  const t = translations[language]
  return { t, language, setLanguage }
}
