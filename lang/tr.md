# 📊 Discord Data Studio

> **[English Documentation](../README.md)** | **Türkçe Döküman**

![Discord Data Studio Banner](../discord_data_studio_banner_1778274731146.png)

Discord verilerinizi analiz etmek, yedeklemek ve yönetmek için tasarlanmış, güçlü ve modern bir masaüstü uygulamasıdır.

## ✨ Özellikler

### 📨 Mesaj Yönetimi
- 🔍 **Gelişmiş Veri İndeksleme**: Tüm DM geçmişinizi ve mesaj verilerinizi hızlıca tarayın ve indeksleyin.
- 🕵️ **Dedektif Modu (Deleted Message Watcher)**: Karşı tarafın sildiği mesajları anında yakalar ve yerel kasanıza (Vault) kaydeder.
- 📸 **Medya Pusu Sistemi**: Silinen mesajlardaki resim ve videoları silinmeden önce otomatik olarak indirir ve yedekler.
- 🧹 **Güvenli Toplu Silme (Purge)**: DM'lerde sadece kendi mesajlarınızı akıllı filtreleme ile saniyeler içinde temizleyin.
- 📂 **Arşivleme ve Yedekleme**: Mesajlarınızı yerel olarak güvenli bir şekilde saklayın ve istediğiniz zaman çevrimdışı görüntüleyin.
- 🔄 **Sonsuz Kaydırma Sayfalama**: Silinen mesajları akıllı sayfalama ile görüntüleyin - optimum performans için her seferde 50 mesaj yüklenir.

### 🗑️ Gelişmiş Silme Sistemi
- 💪 **Hızlı Toplu Silme**: Birden fazla mesajı hızlıca silin (silmeler arası 350ms).
- 📊 **Gerçek Zamanlı Silme İlerlemesi**: Tam olarak hangi mesajın silindiğini gösteren görsel modal.
- ⏱️ **Zaman Takibi**: Silme sırasında geçen süre ve tahmini kalan süre görün.
- ✅ **Başarılı/Hatalı İstatistikler**: Başarılı ve başarısız silmeler için canlı sayaçlar.
- 🔄 **Akıllı Tekrar Deneme Mekanizması**: Başarısız silmeleri rate limit yönetimiyle otomatik olarak tekrar dener.
- 📝 **Mesaj Başına Durum**: Her mesaj mevcut durumunu gösterir (bekliyor, siliniyor, başarılı, hata).

![Mesaj Silme İlerlemesi](../public/message_deleter_process.png)

### 👁️ Kullanıcı İzleme Sistemi
- 📝 **Username İzleme**: Kullanıcıların kullanıcı adı değişikliklerini otomatik olarak kaydedin.
- 🌐 **Global Name İzleme**: Discord görünen isim (display name) değişikliklerini takip edin.
- 🖼️ **Profil Fotoğrafı İzleme**: Avatar değişikliklerini eski ve yeni görselleriyle birlikte kaydedin.
- 🎨 **Banner İzleme**: Profil banner değişikliklerini görsel önizleme ile takip edin.
- 🟢 **Durum İzleme**: Kullanıcıların online/offline/idle/dnd durumlarını gerçek zamanlı olarak izleyin (WebSocket).
- 📊 **Timeline Görünümü**: Tüm değişiklikleri kronolojik sırayla görüntüleyin ve filtreleyin.
- 🎯 **Özelleştirilebilir İzleme**: Her kullanıcı için hangi özelliklerin izleneceğini seçin.

### 📥 Sunucu Export Sistemi
- 🔍 **Guild ID ile Export**: Sadece sunucu ID'si ile tüm sunucu verisini export edin.
- 📂 **Organize Yapı**: Her kanal kendi klasöründe organize içerikle birlikte gelir.
- 💬 **Text Mesajları**: Tüm mesajlar zaman damgalı `.txt` dosyalarında kaydedilir.
- 🖼️ **Medya İndirme**: Mesajlardaki resim ve videoları otomatik olarak indirir.
- 💻 **Code Block'lar**: Code block'ları (``` formatında) ayrı dosyalarda çıkarır ve kaydeder.
- 🔗 **Bağlantılı Medya**: Mesajlarda link olarak paylaşılan medyaları indirir.
- ⚡ **Rate Limit Koruması**: Otomatik rate limit yönetimi ile akıllı tekrar deneme mekanizması.
- 📊 **Gerçek Zamanlı İlerleme**: İstatistikler ve geçen süre ile canlı ilerleme takibi.

![Sunucu Export Sayfası](../public/server_exporter_page.png)

### ⚙️ Ayarlar ve Yapılandırma
- 🔧 **Ayarlar Paneli**: Uygulama davranışını özelleştirin.
- 🔄 **İzleme Kontrolü**: Silinen mesaj izlemeyi açıp kapatabilme.
- 💾 **Yerel Veri Saklama**: Tüm veriler güvenli bir şekilde yerel olarak saklanır.

### 🛡️ Güvenlik ve Performans
- 🛡️ **Anti-Ban Kalkanı**: Discord API limitlerine takılmamak için insan taklidi yapan (jitter) gecikmeler ve cooldown sistemi.
- ⚡ **Gerçek Zamanlı İzleme**: WebSocket bağlantısı ile anlık durum güncellemeleri.
- 🎨 **Modern Arayüz**: Karanlık mod odaklı, hızlı ve kullanıcı dostu React tabanlı arayüz.
- 🚀 **Optimize Performans**: Akıllı sayfalama büyük veri setlerinde yükleme gecikmesini önler.

## 📸 Ekran Görüntüleri

### Ana Panel
DM'lerinizi görüntüleyebileceğiniz, JSON arşivleri yükleyebileceğiniz ve tüm özelliklere erişebileceğiniz ana panel.

![Dashboard Page](../public/dashboard_page.png)

### Kullanıcı İzleme Paneli
Kullanıcı adı, global isim, avatar, banner ve çevrimiçi durumu dahil olmak üzere kullanıcı değişikliklerini gerçek zamanlı olarak izleyin.

![User Tracking Panel](../public/tracker_page.png)

### Silinen Mesajlar Sayfası
Diğer kullanıcılar tarafından silinen mesajları, resimleri ve videoları kanal/sunucu bilgileriyle birlikte görüntüleyin. Artık binlerce mesaj için sayfalama desteği!

![Deleted History Page](../public/deleted_history_page.png)

### Ayarlar Paneli
Silinen mesaj izleme ve diğer tercihleri içeren uygulama davranışını yapılandırın.

![Settings Panel](../public/settings_page.png)

### Giriş Sayfası
Discord token'ınızla kimlik doğrulama yaptığınız giriş ekranı.

![Login Page](../public/login_page.png)

## 🚀 Başlangıç

Projeyi yerel makinenizde çalıştırmak için aşağıdaki adımları izleyin.

### Gereksinimler

- [Node.js](https://nodejs.org/) (v20 veya üzeri önerilir)
- npm veya yarn

### Kurulum

1. Depoyu klonlayın:
   ```bash
   git clone https://github.com/Paradox-Forge/discord-data-studio.git
   ```
2. Proje dizinine gidin:
   ```bash
   cd discord-data-studio
   ```
3. Bağımlılıkları yükleyin:
   ```bash
   npm install
   ```

### Kullanım

Geliştirme modunda başlatmak için:

```bash
npm run dev
```

Uygulamayı paketlemek (Build) için:

```bash
npm run build:desktop
```

### Özellik Kullanımı

#### Kullanıcı İzleme
1. Uygulamaya giriş yapın
2. Sol menüden **"Kullanıcı İzleme"** seçeneğine tıklayın
3. **"+"** butonuna tıklayarak yeni kullanıcı ekleyin
4. Discord User ID'sini girin (Discord'da kullanıcıya sağ tık > ID'yi Kopyala)
5. İzlemek istediğiniz özellikleri seçin:
   - ☑️ Kullanıcı Adı
   - ☑️ Global İsim
   - ☑️ Durum (Online/Offline/Idle/DND)
   - ☑️ Profil Fotoğrafı
   - ☑️ Banner
6. **"Ekle"** butonuna tıklayın
7. Değişiklikler otomatik olarak timeline'da görünecektir

**Not:** Durum izleme için Discord Gateway bağlantısı gereklidir ve gerçek zamanlı çalışır.

#### Sunucu Export
1. Sol menüden **"Server Export"** seçeneğine tıklayın
2. Discord'da Developer Mode'u açın (User Settings > Advanced)
3. Sunucuya sağ tıklayın > **Copy Server ID**
4. Server ID'yi yapıştırın ve **"Doğrula"** butonuna tıklayın
5. **"Seç"** butonu ile export klasörünü belirleyin
6. Export seçeneklerini işaretleyin:
   - ☑️ Text mesajları
   - ☑️ Resimler
   - ☑️ Videolar
   - ☑️ Code block'lar
   - ☑️ Bağlantı olarak paylaşılan medyalar
7. **"Export Başlat"** butonuna tıklayın
8. İlerlemeyi takip edin (istediğiniz zaman iptal edebilirsiniz)

**Export Klasör Yapısı:**
```
export_folder/
└── SunucuAdi_SunucuID/
    ├── kanal-1/
    │   ├── kanal-1.txt
    │   ├── media/
    │   └── codeblocks/
    └── export_info.json
```

**Not:** Büyük sunucularda export işlemi uzun sürebilir. Rate limit koruması otomatik olarak çalışır.

#### Silinen Mesajları Görüntüleme
1. Sol menüden **"Deleted Vault"** seçeneğine tıklayın
2. Silinen tüm mesajlar, kanal/sunucu bilgileriyle birlikte görüntülenir
3. Mesajlardaki görseller ve dosyalar da kaydedilir
4. Daha fazla mesaj yüklemek için aşağı kaydırın (her seferde 50 mesaj)
5. Altta yüklenen/toplam mesaj sayısını gösteren sayacı görün

#### Toplu Mesaj Silme
1. Sol menüden bir DM veya kanal seçin
2. Sağdaki **Filtreler ve İşlemler** panelini kullanın
3. Filtreleri ayarlayın (anahtar kelime, tarih, sadece ekler)
4. Silme limitini girin (0 = hepsi)
5. **"Mesajları Sil"** butonuna tıklayın
6. Silmeyi onaylayın
7. Gerçek zamanlı silme ilerleme modal'ını izleyin:
   - Hangi mesajın şu anda silindiği
   - Başarılı/hatalı sayaçlar
   - Geçen süre
   - Tahmini kalan süre
   - Mesaj başına durum

#### Ayarlar
1. Sol menüden **"Ayarlar"** seçeneğine tıklayın
2. **"Silinen Mesajları İzle"** toggle'ını açıp kapatabilirsiniz
3. Değişiklikler otomatik olarak kaydedilir

## 🛠️ Teknoloji Yığını

- **Framework**: [Electron](https://www.electronjs.org/)
- **Frontend**: [React](https://reactjs.org/) + [Vite](https://vitejs.dev/)
- **Styling**: [Tailwind CSS v4](https://tailwindcss.com/)
- **State Management**: [Zustand](https://github.com/pmndrs/zustand)
- **Networking**: [Axios](https://axios-http.com/) + WebSocket
- **Icons**: [Lucide React](https://lucide.dev/)
- **Date Handling**: [date-fns](https://date-fns.org/)

## 📁 Veri Depolama

Tüm veriler yerel olarak güvenli bir şekilde saklanır:

- **Windows**: `%APPDATA%\discord-data-studio\`
  - `config.json` - Uygulama ayarları ve izlenen kullanıcılar
  - `archives/` - Mesaj arşivleri ve silinen mesajlar
  - `user_tracking/` - Kullanıcı değişiklik logları
  - `logs/` - Uygulama logları

## 🎯 Özellik Detayları

### Kullanıcı İzleme Sistemi

**İzlenebilir Özellikler:**
- **Username**: Kullanıcı adı değişiklikleri (60 saniyede bir kontrol)
- **Global Name**: Discord görünen isim değişiklikleri (60 saniyede bir kontrol)
- **Avatar**: Profil fotoğrafı değişiklikleri (60 saniyede bir kontrol)
- **Banner**: Profil banner değişiklikleri (60 saniyede bir kontrol)
- **Status**: Online/Offline/Idle/DND durumu (gerçek zamanlı, WebSocket)

**Kısıtlamalar:**
- Sadece arkadaş listenizdeki veya ortak sunucudaki kullanıcıları izleyebilirsiniz
- Status izleme için Discord Gateway bağlantısı gereklidir
- Rate limiting koruması mevcuttur (60 saniye polling interval)

### Sunucu Export Sistemi

**Export Özellikleri:**
- Gerçek zamanlı ilerleme takibi
- Otomatik kanal keşfi
- Mesaj sayfalama (batch başına 100 mesaj)
- Retry ile medya indirme
- Code block çıkarma
- Bağlantılı medya algılama
- Export metadata (export_info.json)

**Desteklenen Kanal Tipleri:**
- Text Kanalları (tip 0)
- Duyuru Kanalları (tip 5)
- Forum Kanalları (tip 15)

**Rate Limit Koruması:**
- İstekler arası 1 saniye gecikme
- 429 hatalarında otomatik retry
- Retry-After header'a uyum
- 3 adede kadar retry denemesi

### Silinen Mesaj İzleme

**Özellikler:**
- Gerçek zamanlı yakalama (WebSocket)
- Kanal/Sunucu bilgisi gösterimi
- Medya dosyalarını otomatik indirme
- Timeline görünümü
- Filtreleme ve arama
- Büyük veri setleri için sayfalama (sayfa başına 50 mesaj)

**Desteklenen Kanal Türleri:**
- Direct Messages (DM)
- Group DMs
- Server Channels (Guild)

### Toplu Silme Sistemi

**Performans:**
- Silmeler arası **350ms gecikme** (hız için optimize edilmiş, rate limitlere saygılı)
- Rate limit durumunda otomatik tekrar deneme
- Bireysel mesaj hatalarında devam eder
- Her mesaj için **gerçek zamanlı görsel geri bildirim**

**Güvenlik:**
- DM'lerde sadece kendi mesajlarınızı siler
- Silmeden önce onay dialogu
- Silme sırasında yanlışlıkla kapatılamaz
- Başarısız silmeler için detaylı hata mesajları

## ⚠️ Güvenlik Uyarısı

Bu uygulama Discord Kullanıcı Token'ınızı (User Token) kullanır. Bu tür araçların kullanımı Discord Hizmet Koşulları'nı (ToS) ihlal edebilir. Tüm sorumluluk kullanıcıya aittir. 

**Güvenlik Önlemleri:**
- Token'ınız yalnızca oturum süresince bellekte tutulur
- Token asla sunucularımıza gönderilmez
- Tüm veriler yerel olarak saklanır
- Anti-ban koruması mevcuttur (rate limiting, jitter delays)

**Öneriler:**
- Ana hesabınızı kullanmayın
- Alternatif bir hesap kullanın
- Sorumlu kullanın

## 🤝 Katkıda Bulunma

Katkılarınızı bekliyoruz! Lütfen [CONTRIBUTING.md](../CONTRIBUTING.md) dosyasını okuyun.

## 📞 Destek

Sorunlar için [GitHub Issues](https://github.com/Paradox-Forge/discord-data-studio/issues) kullanın.

## 🙏 Teşekkürler

Bu projeyi kullandığınız için teşekkür ederiz! Yıldız ⭐ vermeyi unutmayın.

## 📄 Lisans

Bu proje **Apache License 2.0** ile lisanslanmıştır. Detaylar için [LICENSE](../LICENSE) dosyasına göz atabilirsiniz.
