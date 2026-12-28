import { create } from 'zustand'
import { DiscordChannel, DiscordMessage } from '@shared/types'
import type { Language } from '../lib/i18n'

const getInitialLanguage = (): Language => {
  try {
    const saved = localStorage.getItem('dds_language')
    if (saved === 'en' || saved === 'tr') return saved
  } catch {
    // ignore
  }
  return 'tr'
}

interface AppState {
  token: string | null
  channels: DiscordChannel[]
  selectedChannelId: string | null
  messages: DiscordMessage[]
  isLoading: boolean
  isArchiveView: boolean
  view: 'messages' | 'deleted' | 'settings' | 'userTracking' | 'serverExport'
  isDeletedModalOpen: boolean
  error: string | null
  currentUserId: string | null
  language: Language
  
  setToken: (token: string | null) => void
  setChannels: (channels: DiscordChannel[]) => void
  addChannel: (channel: DiscordChannel) => void
  setSelectedChannelId: (id: string | null) => void
  setMessages: (messages: DiscordMessage[]) => void
  addMessages: (messages: DiscordMessage[]) => void
  setLoading: (loading: boolean) => void
  setArchiveView: (isArchive: boolean) => void
  setView: (view: 'messages' | 'deleted' | 'settings' | 'userTracking' | 'serverExport') => void
  setDeletedModalOpen: (isOpen: boolean) => void
  setError: (error: string | null) => void
  setCurrentUserId: (id: string | null) => void
  setLanguage: (lang: Language) => void
  reset: () => void
}

export const useStore = create<AppState>((set) => ({
  token: null,
  channels: [],
  selectedChannelId: null,
  messages: [],
  isLoading: false,
  isArchiveView: false,
  view: 'messages',
  isDeletedModalOpen: false,
  error: null,
  currentUserId: null,
  language: getInitialLanguage(),

  setToken: (token) => set({ token }),
  setChannels: (channels) => set({ channels }),
  addChannel: (channel) => set((state) => ({ 
    channels: state.channels.find(c => c.id === channel.id) ? state.channels : [channel, ...state.channels] 
  })),
  setSelectedChannelId: (id) => set({ selectedChannelId: id, messages: [], isArchiveView: false, view: 'messages' }),
  setMessages: (messages) => set({ messages }),
  addMessages: (newMessages) => set((state) => ({ 
    messages: [...state.messages, ...newMessages] 
  })),
  setLoading: (loading) => set({ isLoading: loading }),
  setArchiveView: (isArchive) => set((state) => ({ 
    isArchiveView: isArchive, 
    selectedChannelId: isArchive ? null : state.selectedChannelId,
    view: 'messages'
  })),
  setView: (view) => set({ view }),
  setDeletedModalOpen: (isOpen) => set({ isDeletedModalOpen: isOpen }),
  setError: (error) => set({ error }),
  setCurrentUserId: (id) => set({ currentUserId: id }),
  setLanguage: (language) => {
    try {
      localStorage.setItem('dds_language', language)
    } catch {
      // ignore
    }
    set({ language })
  },
  reset: () => {
    // Clear token from config on logout
    window.api.updateConfig({ discordToken: null })
    set({ token: null, channels: [], selectedChannelId: null, messages: [], error: null, isArchiveView: false, view: 'messages', isDeletedModalOpen: false, currentUserId: null })
  }
}))
