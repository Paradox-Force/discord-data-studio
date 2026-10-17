# 📊 Discord Data Studio

> **English Documentation** | **[Türkçe Döküman](lang/tr.md)**

![Discord Data Studio Banner](discord_data_studio_banner_1778274731146.png)

A powerful and modern desktop application designed to analyze, backup, and manage your Discord data with advanced tracking and monitoring capabilities.

## ✨ Features

### 📨 Message Management
- 🔍 **Advanced Data Indexing**: Quickly scan and index your entire DM history and message data.
- 🕵️ **Detective Mode (Deleted Message Watcher)**: Instantly captures messages deleted by others and saves them to your local Vault.
- 📸 **Media Ambush System**: Automatically downloads and backs up images and videos from deleted messages before they're gone.
- 🧹 **Safe Bulk Delete (Purge)**: Clean your own messages in DMs within seconds using smart filtering.
- 📂 **Archiving and Backup**: Safely store your messages locally and view them offline anytime.
- 🔄 **Infinite Scroll Pagination**: View deleted messages with intelligent pagination - loads 50 messages at a time for optimal performance.

### 🗑️ Advanced Deletion System
- 💪 **Fast Bulk Deletion**: Delete multiple messages quickly (350ms between deletions).
- 📊 **Real-Time Deletion Progress**: Visual modal showing exactly which message is being deleted.
- ⏱️ **Time Tracking**: See elapsed time and estimated time remaining during deletion.
- ✅ **Success/Error Statistics**: Live counters for successful and failed deletions.
- 🔄 **Smart Retry Mechanism**: Automatically retries failed deletions with rate limit handling.
- 📝 **Per-Message Status**: Each message shows its current status (pending, deleting, success, error).

![Message Deletion Progress](public/message_deleter_process.png)

### 👁️ User Tracking System
- 📝 **Username Tracking**: Automatically log user name changes.
- 🌐 **Global Name Tracking**: Track Discord display name (global name) changes.
- 🖼️ **Profile Picture Tracking**: Log avatar changes with before/after visuals.
- 🎨 **Banner Tracking**: Track profile banner changes with visual previews.
- 🟢 **Status Tracking**: Monitor users' online/offline/idle/dnd status in real-time (WebSocket).
- 📊 **Timeline View**: View all changes chronologically with filtering options.
- 🎯 **Customizable Tracking**: Choose which features to track for each user.

### 📥 Server Export System
- 🔍 **Guild ID Export**: Export entire Discord server data with just the server ID.
- 📂 **Organized Structure**: Each channel gets its own folder with organized content.
- 💬 **Text Messages**: All messages saved with timestamps in `.txt` files.
- 🖼️ **Media Download**: Automatically downloads images and videos from messages.
- 💻 **Code Blocks**: Extracts and saves code blocks (``` formatted) in separate files.
- 🔗 **Linked Media**: Downloads media shared as links in messages.
- ⚡ **Rate Limit Protection**: Smart retry mechanism with automatic rate limit handling.
- 📊 **Real-Time Progress**: Live progress tracking with statistics and elapsed time.

![Server Export Page](public/server_exporter_page.png)

### ⚙️ Settings and Configuration
- 🔧 **Settings Panel**: Customize application behavior.
- 🔄 **Tracking Control**: Enable or disable deleted message tracking.
- 💾 **Local Data Storage**: All data is securely stored locally.

### 🛡️ Security and Performance
- 🛡️ **Anti-Ban Shield**: Jitter delays and cooldown system to avoid Discord API limits with human-like behavior.
- ⚡ **Real-Time Monitoring**: Instant status updates via WebSocket connection.
- 🎨 **Modern Interface**: Dark mode focused, fast and user-friendly React-based interface.
- 🚀 **Optimized Performance**: Intelligent pagination prevents loading lag with large datasets.

## 📸 Screenshots

### Dashboard Page
The main dashboard where you can view DMs, upload JSON archives, and access all features.

![Dashboard Page](public/dashboard_page.png)

### User Tracking Panel
Track user changes including username, global name, avatar, banner, and online status in real-time.

![User Tracking Panel](public/tracker_page.png)

### Deleted History Page
View messages, pictures, and videos that have been deleted by other users, with channel/server information. Now with pagination support for thousands of messages!

![Deleted History Page](public/deleted_history_page.png)

### Settings Panel
Configure application behavior including deleted message tracking and other preferences.

![Settings Panel](public/settings_page.png)

### Login Page
The login screen where you authenticate with your Discord token.

![Login Page](public/login_page.png)

## 🚀 Getting Started

Follow these steps to run the project on your local machine.

### Prerequisites

- [Node.js](https://nodejs.org/) (v20 or higher recommended)
- npm or yarn

### Installation

1. Clone the repository:
   ```bash
   git clone https://github.com/Paradox-Forge/discord-data-studio.git
   ```
2. Navigate to the project directory:
   ```bash
   cd discord-data-studio
   ```
3. Install dependencies:
   ```bash
   npm install
   ```

### Usage

To start in development mode:

```bash
npm run dev
```

To build the application:

```bash
npm run build:desktop
```

### Feature Usage

#### User Tracking
1. Log in to the application
2. Click on **"User Tracking"** option from the left menu
3. Click the **"+"** button to add a new user
4. Enter the Discord User ID (Right-click on user in Discord > Copy ID)
5. Select the features you want to track:
   - ☑️ Username
   - ☑️ Global Name
   - ☑️ Status (Online/Offline/Idle/DND)
   - ☑️ Avatar
   - ☑️ Banner
6. Click the **"Add"** button
7. Changes will automatically appear in the timeline

**Note:** Status tracking requires Discord Gateway connection and works in real-time.

#### Server Export
1. Click on **"Server Export"** option from the left menu
2. Enable Developer Mode in Discord (User Settings > Advanced)
3. Right-click on server → **Copy Server ID**
4. Paste the Server ID and click **"Validate"**
5. Click **"Select"** button to choose export folder
6. Select export options:
   - ☑️ Text messages
   - ☑️ Images
   - ☑️ Videos
   - ☑️ Code blocks
   - ☑️ Linked media
7. Click **"Start Export"** button
8. Monitor progress (you can abort anytime)

**Export Folder Structure:**
```
export_folder/
└── ServerName_ServerID/
    ├── channel-1/
    │   ├── channel-1.txt
    │   ├── media/
    │   └── codeblocks/
    └── export_info.json
```

**Note:** Large servers may take longer to export. Rate limit protection works automatically.

#### Viewing Deleted Messages
1. Click on **"Deleted Vault"** option from the left menu
2. All deleted messages are displayed with channel/server information
3. Images and files from messages are also saved
4. Scroll down to load more messages automatically (50 at a time)
5. See the message counter at the bottom showing loaded vs. total messages

#### Bulk Message Deletion
1. Select a DM or channel from the left menu
2. Use the **Filters & Actions** panel on the right
3. Set filters (keyword, date, attachments only)
4. Enter deletion limit (0 = all)
5. Click **"Delete Messages"**
6. Confirm the deletion
7. Watch the real-time deletion progress modal showing:
   - Which message is currently being deleted
   - Success/error counts
   - Elapsed time
   - Estimated time remaining
   - Individual message status

#### Settings
1. Click on **"Settings"** option from the left menu
2. Toggle **"Track Deleted Messages"** on or off
3. Changes are saved automatically

## 🛠️ Technology Stack

- **Framework**: [Electron](https://www.electronjs.org/)
- **Frontend**: [React](https://reactjs.org/) + [Vite](https://vitejs.dev/)
- **Styling**: [Tailwind CSS v4](https://tailwindcss.com/)
- **State Management**: [Zustand](https://github.com/pmndrs/zustand)
- **Networking**: [Axios](https://axios-http.com/) + WebSocket
- **Icons**: [Lucide React](https://lucide.dev/)
- **Date Handling**: [date-fns](https://date-fns.org/)

## 📁 Data Storage

All data is stored locally and securely:

- **Windows**: `%APPDATA%\discord-data-studio\`
  - `config.json` - Application settings and tracked users
  - `archives/` - Message archives and deleted messages
  - `user_tracking/` - User change logs
  - `logs/` - Application logs

## 🎯 Feature Details

### User Tracking System

**Trackable Features:**
- **Username**: User name changes (checked every 60 seconds)
- **Global Name**: Discord display name changes (checked every 60 seconds)
- **Avatar**: Profile picture changes (checked every 60 seconds)
- **Banner**: Profile banner changes (checked every 60 seconds)
- **Status**: Online/Offline/Idle/DND status (real-time via WebSocket)

**Limitations:**
- You can only track users in your friend list or shared servers
- Status tracking requires Discord Gateway connection
- Rate limiting protection is in place (60-second polling interval)

### Server Export System

**Export Features:**
- Real-time progress tracking
- Automatic channel discovery
- Message pagination (100 messages per batch)
- Media download with retry
- Code block extraction
- Linked media detection
- Export metadata (export_info.json)

**Supported Channel Types:**
- Text Channels (type 0)
- Announcement Channels (type 5)
- Forum Channels (type 15)

**Rate Limit Protection:**
- 1 second delay between requests
- Automatic retry on 429 errors
- Respects Retry-After header
- Up to 3 retry attempts

### Deleted Message Tracking

**Features:**
- Real-time capture (WebSocket)
- Channel/Server information display
- Automatic media file downloading
- Timeline view
- Filtering and search
- Pagination for large datasets (50 messages per page)

**Supported Channel Types:**
- Direct Messages (DM)
- Group DMs
- Server Channels (Guild)

### Bulk Deletion System

**Performance:**
- **350ms delay** between deletions (optimized for speed while respecting rate limits)
- Automatic retry with exponential backoff on rate limits
- Continues on individual message failures
- **Real-time visual feedback** for every message

**Safety:**
- Only deletes your own messages in DMs
- Confirmation dialog before deletion
- Cannot be accidentally closed during deletion
- Detailed error messages for failed deletions

## ⚠️ Security Warning

This application uses your Discord User Token. Using such tools may violate Discord's Terms of Service (ToS). All responsibility lies with the user.

**Security Measures:**
- Your token is only kept in memory during the session
- Token is never sent to our servers
- All data is stored locally
- Anti-ban protection is in place (rate limiting, jitter delays)

**Recommendations:**
- Don't use your main account
- Use an alternative account
- Use responsibly

## 🤝 Contributing

We welcome contributions! Please read [CONTRIBUTING.md](CONTRIBUTING.md) for details.

## 📞 Support

Use [GitHub Issues](https://github.com/Paradox-Forge/discord-data-studio/issues) for any problems or questions.

## 🙏 Thanks

Thank you for using this project! Don't forget to give it a star ⭐

## 📄 License

This project is licensed under the **Apache License 2.0**. See the [LICENSE](LICENSE) file for details.
