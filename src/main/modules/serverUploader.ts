import axios from 'axios'
import fs from 'fs'
import path from 'path'
import log from 'electron-log'
import FormData from 'form-data'

const BASE_URL = 'https://discord.com/api/v10'

interface UploadOptions {
  guildId: string
  token: string
  importPath: string
  baseName: string // dehsxt, myserver, etc.
}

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

interface ChannelMapping {
  folderName: string
  folderPath: string
  categoryId: string
  channelId: string
  channelName: string
}

class ServerUploader {
  private abortController: AbortController | null = null

  async createCategory(guildId: string, name: string, position: number, token: string): Promise<string | null> {
    try {
      const response = await axios.post(
        `${BASE_URL}/guilds/${guildId}/channels`,
        {
          name,
          type: 4, // Category
          position
        },
        {
          headers: { Authorization: token, 'Content-Type': 'application/json' }
        }
      )
      return response.data.id
    } catch (error: any) {
      log.error('Failed to create category:', error.response?.data)
      return null
    }
  }

  async createChannel(
    guildId: string,
    name: string,
    categoryId: string,
    position: number,
    token: string
  ): Promise<string | null> {
    try {
      const response = await axios.post(
        `${BASE_URL}/guilds/${guildId}/channels`,
        {
          name,
          type: 0, // Text channel
          parent_id: categoryId,
          position
        },
        {
          headers: { Authorization: token, 'Content-Type': 'application/json' }
        }
      )
      return response.data.id
    } catch (error: any) {
      log.error('Failed to create channel:', error.response?.data)
      return null
    }
  }

  async uploadFile(channelId: string, filepath: string, token: string): Promise<boolean> {
    try {
      const form = new FormData()
      form.append('file', fs.createReadStream(filepath))

      const response = await axios.post(
        `${BASE_URL}/channels/${channelId}/messages`,
        form,
        {
          headers: {
            Authorization: token,
            ...form.getHeaders()
          }
        }
      )

      return response.status === 200
    } catch (error: any) {
      if (error.response?.status === 429) {
        const retryAfter = (error.response.data?.retry_after || 2) * 1000
        log.warn(`Rate limited, waiting ${retryAfter}ms`)
        await this.sleep(retryAfter)
        return false // Will retry
      }
      log.error('Failed to upload file:', error.response?.data)
      return false
    }
  }

  async sendMessage(channelId: string, content: string, token: string): Promise<boolean> {
    try {
      const response = await axios.post(
        `${BASE_URL}/channels/${channelId}/messages`,
        { content },
        {
          headers: { Authorization: token, 'Content-Type': 'application/json' }
        }
      )
      return response.status === 200
    } catch (error: any) {
      if (error.response?.status === 429) {
        const retryAfter = (error.response.data?.retry_after || 2) * 1000
        await this.sleep(retryAfter)
        return false
      }
      log.error('Failed to send message:', error.response?.data)
      return false
    }
  }

  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms))
  }

  private sanitizeChannelName(name: string): string {
    // Discord channel names: lowercase, no spaces, only - and _
    return name
      .toLowerCase()
      .replace(/\s+/g, '-')
      .replace(/[^a-z0-9\-_]/g, '')
      .substring(0, 100)
  }

  private chunkArray<T>(array: T[], size: number): T[][] {
    const chunks: T[][] = []
    for (let i = 0; i < array.length; i += size) {
      chunks.push(array.slice(i, i + size))
    }
    return chunks
  }

  async uploadToServer(
    options: UploadOptions,
    onProgress: (progress: UploadProgress) => void
  ): Promise<{ success: boolean; error?: string }> {
    this.abortController = new AbortController()
    const startTime = Date.now()

    try {
      // Stage 1: Initialize
      onProgress({
        stage: 'init',
        folderProgress: 0,
        totalFolders: 0,
        uploadedMessages: 0,
        uploadedMedia: 0,
        uploadedCodeBlocks: 0,
        elapsedTime: 0
      })

      // Read import directory structure
      if (!fs.existsSync(options.importPath)) {
        return { success: false, error: 'Import path does not exist' }
      }

      const folders = fs.readdirSync(options.importPath, { withFileTypes: true })
        .filter(dirent => dirent.isDirectory())
        .map(dirent => dirent.name)

      if (folders.length === 0) {
        return { success: false, error: 'No folders found in import path' }
      }

      log.info(`Found ${folders.length} folders to import`)

      // Stage 2: Create categories and channels
      onProgress({
        stage: 'categories',
        folderProgress: 0,
        totalFolders: folders.length,
        uploadedMessages: 0,
        uploadedMedia: 0,
        uploadedCodeBlocks: 0,
        elapsedTime: Date.now() - startTime
      })

      const channelMappings: ChannelMapping[] = []
      const categoriesNeeded = Math.ceil(folders.length / 12)

      for (let catIndex = 0; catIndex < categoriesNeeded; catIndex++) {
        if (this.abortController.signal.aborted) {
          return { success: false, error: 'Upload cancelled by user' }
        }

        const categoryName = `${options.baseName}-${catIndex + 1}`
        log.info(`Creating category: ${categoryName}`)

        const categoryId = await this.createCategory(
          options.guildId,
          categoryName,
          catIndex,
          options.token
        )

        if (!categoryId) {
          return { success: false, error: `Failed to create category ${categoryName}` }
        }

        await this.sleep(500) // Rate limit protection

        // Create channels in this category (max 12)
        const foldersInCategory = folders.slice(catIndex * 12, (catIndex + 1) * 12)

        onProgress({
          stage: 'channels',
          folderProgress: (catIndex / categoriesNeeded) * 100,
          totalFolders: folders.length,
          uploadedMessages: 0,
          uploadedMedia: 0,
          uploadedCodeBlocks: 0,
          elapsedTime: Date.now() - startTime
        })

        for (let i = 0; i < foldersInCategory.length; i++) {
          if (this.abortController.signal.aborted) {
            return { success: false, error: 'Upload cancelled by user' }
          }

          const folderName = foldersInCategory[i]
          const channelName = this.sanitizeChannelName(folderName)

          log.info(`Creating channel: ${channelName} in category ${categoryName}`)

          const channelId = await this.createChannel(
            options.guildId,
            channelName,
            categoryId,
            i,
            options.token
          )

          if (!channelId) {
            log.error(`Failed to create channel ${channelName}`)
            continue
          }

          channelMappings.push({
            folderName,
            folderPath: path.join(options.importPath, folderName),
            categoryId,
            channelId,
            channelName
          })

          await this.sleep(500) // Rate limit protection
        }
      }

      // Stage 3: Upload content
      let totalUploaded = 0
      let totalMedia = 0
      let totalCodeBlocks = 0

      for (let i = 0; i < channelMappings.length; i++) {
        if (this.abortController.signal.aborted) {
          return { success: false, error: 'Upload cancelled by user' }
        }

        const mapping = channelMappings[i]

        onProgress({
          stage: 'uploading',
          currentFolder: mapping.folderName,
          folderProgress: (i / channelMappings.length) * 100,
          totalFolders: channelMappings.length,
          uploadedMessages: totalUploaded,
          uploadedMedia: totalMedia,
          uploadedCodeBlocks: totalCodeBlocks,
          elapsedTime: Date.now() - startTime
        })

        log.info(`Uploading content for ${mapping.folderName}`)

        // Upload text messages
        const textFile = path.join(mapping.folderPath, `${mapping.folderName}.txt`)
        if (fs.existsSync(textFile)) {
          const content = fs.readFileSync(textFile, 'utf-8')
          // Split by message separator and upload in chunks
          const messages = content.split(/\n\n+/).filter(m => m.trim())

          // Send in batches of 5 messages
          const batches = this.chunkArray(messages, 5)

          for (const batch of batches) {
            for (const message of batch) {
              if (message.length > 2000) {
                // Split long messages
                const chunks = message.match(/.{1,1990}/gs) || []
                for (const chunk of chunks) {
                  const sent = await this.sendMessage(mapping.channelId, chunk, options.token)
                  if (sent) totalUploaded++
                  await this.sleep(1000) // 1 second between messages
                }
              } else {
                const sent = await this.sendMessage(mapping.channelId, message, options.token)
                if (sent) totalUploaded++
                await this.sleep(1000)
              }
            }
          }
        }

        // Upload media files
        const mediaDir = path.join(mapping.folderPath, 'media')
        if (fs.existsSync(mediaDir)) {
          const mediaFiles = fs.readdirSync(mediaDir)

          for (const mediaFile of mediaFiles) {
            if (this.abortController.signal.aborted) break

            const filepath = path.join(mediaDir, mediaFile)
            const stats = fs.statSync(filepath)

            // Discord limit: 25MB for normal users, 500MB for nitro
            if (stats.size > 25 * 1024 * 1024) {
              log.warn(`File too large: ${mediaFile} (${stats.size} bytes)`)
              continue
            }

            const uploaded = await this.uploadFile(mapping.channelId, filepath, options.token)
            if (uploaded) totalMedia++

            await this.sleep(2000) // 2 seconds between file uploads

            onProgress({
              stage: 'uploading',
              currentFolder: mapping.folderName,
              folderProgress: (i / channelMappings.length) * 100,
              totalFolders: channelMappings.length,
              uploadedMessages: totalUploaded,
              uploadedMedia: totalMedia,
              uploadedCodeBlocks: totalCodeBlocks,
              elapsedTime: Date.now() - startTime
            })
          }
        }

        // Upload code blocks
        const codeBlocksDir = path.join(mapping.folderPath, 'codeblocks')
        if (fs.existsSync(codeBlocksDir)) {
          const codeFiles = fs.readdirSync(codeBlocksDir)

          for (const codeFile of codeFiles) {
            if (this.abortController.signal.aborted) break

            const filepath = path.join(codeBlocksDir, codeFile)
            const code = fs.readFileSync(filepath, 'utf-8')
            const extension = path.extname(codeFile).substring(1)

            // Send as code block
            const codeMessage = `\`\`\`${extension}\n${code}\n\`\`\``

            if (codeMessage.length <= 2000) {
              const sent = await this.sendMessage(mapping.channelId, codeMessage, options.token)
              if (sent) totalCodeBlocks++
            } else {
              // Upload as file if too long
              const uploaded = await this.uploadFile(mapping.channelId, filepath, options.token)
              if (uploaded) totalCodeBlocks++
            }

            await this.sleep(1000)

            onProgress({
              stage: 'uploading',
              currentFolder: mapping.folderName,
              folderProgress: (i / channelMappings.length) * 100,
              totalFolders: channelMappings.length,
              uploadedMessages: totalUploaded,
              uploadedMedia: totalMedia,
              uploadedCodeBlocks: totalCodeBlocks,
              elapsedTime: Date.now() - startTime
            })
          }
        }
      }

      // Complete
      onProgress({
        stage: 'complete',
        folderProgress: 100,
        totalFolders: channelMappings.length,
        uploadedMessages: totalUploaded,
        uploadedMedia: totalMedia,
        uploadedCodeBlocks: totalCodeBlocks,
        elapsedTime: Date.now() - startTime
      })

      log.info('Upload completed successfully')
      return { success: true }
    } catch (error: any) {
      log.error('Upload error:', error)
      onProgress({
        stage: 'error',
        folderProgress: 0,
        totalFolders: 0,
        uploadedMessages: 0,
        uploadedMedia: 0,
        uploadedCodeBlocks: 0,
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

export const serverUploader = new ServerUploader()
