import axios from 'axios'
import fs from 'fs'
import path from 'path'
import log from 'electron-log'

const BASE_URL = 'https://discord.com/api/v10'

interface ExportOptions {
  guildId: string
  token: string
  outputPath: string
  includeText: boolean
  includeImages: boolean
  includeVideos: boolean
  includeCodeBlocks: boolean
  includeLinkedMedia: boolean
}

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

interface DiscordGuild {
  id: string
  name: string
  icon: string | null
  owner_id: string
  member_count?: number
}

interface DiscordChannel {
  id: string
  name: string
  type: number
  position: number
  parent_id?: string | null
}

interface DiscordMessage {
  id: string
  content: string
  timestamp: string
  author: {
    id: string
    username: string
    discriminator: string
    avatar: string | null
  }
  attachments: Array<{
    id: string
    filename: string
    url: string
    proxy_url: string
    size: number
    width?: number
    height?: number
    content_type?: string
  }>
  embeds: any[]
}

class ServerExporter {
  private abortController: AbortController | null = null

  async validateGuild(guildId: string, token: string): Promise<DiscordGuild | null> {
    try {
      const response = await axios.get(`${BASE_URL}/guilds/${guildId}`, {
        headers: { Authorization: token }
      })
      return response.data
    } catch (error: any) {
      log.error('Failed to validate guild:', error.response?.status)
      return null
    }
  }

  async getGuildChannels(guildId: string, token: string): Promise<DiscordChannel[]> {
    try {
      const response = await axios.get(`${BASE_URL}/guilds/${guildId}/channels`, {
        headers: { Authorization: token }
      })
      // Filter only text channels (type 0, 5, 15)
      return response.data.filter((ch: DiscordChannel) => 
        [0, 5, 15].includes(ch.type)
      )
    } catch (error: any) {
      log.error('Failed to get guild channels:', error)
      return []
    }
  }

  async fetchChannelMessages(
    channelId: string, 
    token: string,
    onProgress?: (messages: DiscordMessage[]) => void
  ): Promise<DiscordMessage[]> {
    const allMessages: DiscordMessage[] = []
    let lastMessageId: string | undefined = undefined
    let retryCount = 0
    const maxRetries = 3

    while (true) {
      if (this.abortController?.signal.aborted) {
        log.info('Export aborted by user')
        break
      }

      try {
        const url = `${BASE_URL}/channels/${channelId}/messages`
        const params: any = { limit: 100 }
        if (lastMessageId) params.before = lastMessageId

        const response = await axios.get(url, {
          headers: { Authorization: token },
          params
        })

        const messages: DiscordMessage[] = response.data
        
        if (messages.length === 0) break

        allMessages.push(...messages)
        onProgress?.(messages)

        lastMessageId = messages[messages.length - 1].id
        retryCount = 0 // Reset retry count on success

        // Rate limit protection
        await this.sleep(1000)
      } catch (error: any) {
        if (error.response?.status === 429) {
          // Rate limited
          const retryAfter = (error.response.data?.retry_after || 5) * 1000
          log.warn(`Rate limited, waiting ${retryAfter}ms`)
          await this.sleep(retryAfter)
          
          if (retryCount < maxRetries) {
            retryCount++
            continue
          } else {
            log.error('Max retries reached for rate limit')
            break
          }
        } else if (error.response?.status === 403) {
          log.warn(`No access to channel ${channelId}`)
          break
        } else {
          log.error('Error fetching messages:', error.response?.status)
          
          if (retryCount < maxRetries) {
            retryCount++
            await this.sleep(3000)
            continue
          } else {
            break
          }
        }
      }
    }

    return allMessages
  }

  extractCodeBlocks(content: string): Array<{ language: string; code: string }> {
    const codeBlockRegex = /```(\w+)?\n([\s\S]*?)```/g
    const codeBlocks: Array<{ language: string; code: string }> = []
    let match

    while ((match = codeBlockRegex.exec(content)) !== null) {
      codeBlocks.push({
        language: match[1] || 'txt',
        code: match[2]
      })
    }

    return codeBlocks
  }

  extractLinkedMedia(content: string): string[] {
    const urlRegex = /(https?:\/\/[^\s]+\.(png|jpg|jpeg|gif|webp|mp4|mov|webm|avi))/gi
    const matches = content.match(urlRegex)
    return matches || []
  }

  async downloadMedia(url: string, filepath: string): Promise<boolean> {
    try {
      const response = await axios({
        url,
        method: 'GET',
        responseType: 'stream',
        timeout: 30000
      })

      const writer = fs.createWriteStream(filepath)
      response.data.pipe(writer)

      return new Promise((resolve) => {
        writer.on('finish', () => resolve(true))
        writer.on('error', (err) => {
          log.error('Download error:', err)
          resolve(false)
        })
      })
    } catch (error) {
      log.error('Failed to download media:', error)
      return false
    }
  }

  sanitizeFilename(name: string): string {
    return name.replace(/[<>:"/\\|?*]/g, '_').replace(/\s+/g, '-')
  }

  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms))
  }

  async exportServer(
    options: ExportOptions,
    onProgress: (progress: ExportProgress) => void
  ): Promise<{ success: boolean; error?: string }> {
    this.abortController = new AbortController()
    const startTime = Date.now()

    try {
      // Stage 1: Validate guild
      onProgress({
        stage: 'init',
        channelProgress: 0,
        totalChannels: 0,
        messageCount: 0,
        mediaCount: 0,
        codeBlockCount: 0,
        elapsedTime: 0
      })

      const guild = await this.validateGuild(options.guildId, options.token)
      if (!guild) {
        return { success: false, error: 'Guild not found or no access' }
      }

      log.info(`Starting export for guild: ${guild.name}`)

      // Stage 2: Get channels
      onProgress({
        stage: 'channels',
        channelProgress: 0,
        totalChannels: 0,
        messageCount: 0,
        mediaCount: 0,
        codeBlockCount: 0,
        elapsedTime: Date.now() - startTime
      })

      const channels = await this.getGuildChannels(options.guildId, options.token)
      if (channels.length === 0) {
        return { success: false, error: 'No accessible channels found' }
      }

      log.info(`Found ${channels.length} channels`)

      // Create base directory
      const sanitizedGuildName = this.sanitizeFilename(guild.name)
      const guildDir = path.join(options.outputPath, `${sanitizedGuildName}_${guild.id}`)
      
      if (!fs.existsSync(guildDir)) {
        fs.mkdirSync(guildDir, { recursive: true })
      }

      const exportInfo: any = {
        version: '1.0.0',
        exportedAt: new Date().toISOString(),
        guild: {
          id: guild.id,
          name: guild.name,
          memberCount: guild.member_count || 0
        },
        channels: [],
        statistics: {
          totalMessages: 0,
          totalMedia: 0,
          totalCodeBlocks: 0,
          totalSize: 0,
          duration: ''
        }
      }

      // Stage 3: Process each channel
      let totalMessageCount = 0
      let totalMediaCount = 0
      let totalCodeBlockCount = 0

      for (let i = 0; i < channels.length; i++) {
        const channel = channels[i]
        
        if (this.abortController.signal.aborted) {
          return { success: false, error: 'Export cancelled by user' }
        }

        onProgress({
          stage: 'messages',
          currentChannel: channel.name,
          channelProgress: (i / channels.length) * 100,
          totalChannels: channels.length,
          messageCount: totalMessageCount,
          mediaCount: totalMediaCount,
          codeBlockCount: totalCodeBlockCount,
          elapsedTime: Date.now() - startTime
        })

        log.info(`Processing channel: ${channel.name}`)

        // Create channel directory
        const sanitizedChannelName = this.sanitizeFilename(channel.name)
        const channelDir = path.join(guildDir, sanitizedChannelName)
        
        if (!fs.existsSync(channelDir)) {
          fs.mkdirSync(channelDir, { recursive: true })
        }

        // Fetch messages
        const messages = await this.fetchChannelMessages(
          channel.id,
          options.token,
          (batch) => {
            totalMessageCount += batch.length
            onProgress({
              stage: 'messages',
              currentChannel: channel.name,
              channelProgress: (i / channels.length) * 100,
              totalChannels: channels.length,
              messageCount: totalMessageCount,
              mediaCount: totalMediaCount,
              codeBlockCount: totalCodeBlockCount,
              elapsedTime: Date.now() - startTime
            })
          }
        )

        log.info(`Fetched ${messages.length} messages from ${channel.name}`)

        let channelMediaCount = 0
        let channelCodeBlockCount = 0

        // Save text messages
        if (options.includeText && messages.length > 0) {
          const textFile = path.join(channelDir, `${sanitizedChannelName}.txt`)
          const textStream = fs.createWriteStream(textFile, { encoding: 'utf-8' })

          for (const msg of messages) {
            const timestamp = new Date(msg.timestamp).toLocaleString('tr-TR')
            const author = `${msg.author.username}#${msg.author.discriminator}`
            
            textStream.write(`[${timestamp}] ${author}\n`)
            
            if (msg.content) {
              textStream.write(`${msg.content}\n`)
            }

            // Handle attachments
            if (msg.attachments.length > 0) {
              for (const att of msg.attachments) {
                textStream.write(`[Dosya: ${att.filename}]\n`)
              }
            }

            textStream.write(`\n`)
          }

          textStream.end()
        }

        // Process media and code blocks
        const mediaDir = path.join(channelDir, 'media')
        const codeBlocksDir = path.join(channelDir, 'codeblocks')

        if (options.includeImages || options.includeVideos) {
          if (!fs.existsSync(mediaDir)) {
            fs.mkdirSync(mediaDir, { recursive: true })
          }
        }

        if (options.includeCodeBlocks) {
          if (!fs.existsSync(codeBlocksDir)) {
            fs.mkdirSync(codeBlocksDir, { recursive: true })
          }
        }

        for (const msg of messages) {
          // Download attachments
          if (options.includeImages || options.includeVideos) {
            for (const att of msg.attachments) {
              const isImage = /\.(png|jpg|jpeg|gif|webp)$/i.test(att.filename)
              const isVideo = /\.(mp4|mov|webm|avi)$/i.test(att.filename)

              if ((isImage && options.includeImages) || (isVideo && options.includeVideos)) {
                onProgress({
                  stage: 'media',
                  currentChannel: channel.name,
                  channelProgress: (i / channels.length) * 100,
                  totalChannels: channels.length,
                  messageCount: totalMessageCount,
                  mediaCount: totalMediaCount,
                  codeBlockCount: totalCodeBlockCount,
                  elapsedTime: Date.now() - startTime
                })

                const filename = `${msg.id}_${att.filename}`
                const filepath = path.join(mediaDir, filename)
                const downloaded = await this.downloadMedia(att.url, filepath)
                
                if (downloaded) {
                  channelMediaCount++
                  totalMediaCount++
                }

                await this.sleep(500) // Rate limit protection
              }
            }
          }

          // Extract and save code blocks
          if (options.includeCodeBlocks && msg.content) {
            const codeBlocks = this.extractCodeBlocks(msg.content)
            
            for (let j = 0; j < codeBlocks.length; j++) {
              const block = codeBlocks[j]
              const filename = `code_${msg.id}_${j}.${block.language}`
              const filepath = path.join(codeBlocksDir, filename)
              fs.writeFileSync(filepath, block.code, 'utf-8')
              channelCodeBlockCount++
              totalCodeBlockCount++
            }
          }

          // Download linked media
          if (options.includeLinkedMedia && msg.content) {
            const linkedUrls = this.extractLinkedMedia(msg.content)
            
            for (const url of linkedUrls) {
              const isImage = /\.(png|jpg|jpeg|gif|webp)$/i.test(url)
              const isVideo = /\.(mp4|mov|webm|avi)$/i.test(url)

              if ((isImage && options.includeImages) || (isVideo && options.includeVideos)) {
                const urlParts = url.split('/')
                const filename = `linked_${msg.id}_${urlParts[urlParts.length - 1]}`
                const filepath = path.join(mediaDir, filename)
                
                const downloaded = await this.downloadMedia(url, filepath)
                if (downloaded) {
                  channelMediaCount++
                  totalMediaCount++
                }

                await this.sleep(500)
              }
            }
          }
        }

        // Add channel info to export metadata
        exportInfo.channels.push({
          id: channel.id,
          name: channel.name,
          type: channel.type,
          messageCount: messages.length,
          mediaCount: channelMediaCount,
          codeBlockCount: channelCodeBlockCount
        })
      }

      // Save export info
      const elapsedMs = Date.now() - startTime
      const minutes = Math.floor(elapsedMs / 60000)
      const seconds = Math.floor((elapsedMs % 60000) / 1000)

      exportInfo.statistics = {
        totalMessages: totalMessageCount,
        totalMedia: totalMediaCount,
        totalCodeBlocks: totalCodeBlockCount,
        duration: `${minutes}m ${seconds}s`
      }

      const infoPath = path.join(guildDir, 'export_info.json')
      fs.writeFileSync(infoPath, JSON.stringify(exportInfo, null, 2), 'utf-8')

      onProgress({
        stage: 'complete',
        channelProgress: 100,
        totalChannels: channels.length,
        messageCount: totalMessageCount,
        mediaCount: totalMediaCount,
        codeBlockCount: totalCodeBlockCount,
        elapsedTime: elapsedMs
      })

      log.info('Export completed successfully')
      return { success: true }
    } catch (error: any) {
      log.error('Export error:', error)
      onProgress({
        stage: 'error',
        channelProgress: 0,
        totalChannels: 0,
        messageCount: 0,
        mediaCount: 0,
        codeBlockCount: 0,
        error: error.message,
        elapsedTime: Date.now() - startTime
      })
      return { success: false, error: error.message }
    }
  }

  abort() {
    this.abortController?.abort()
  }
}

export const serverExporter = new ServerExporter()
