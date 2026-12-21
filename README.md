# Toplantı · KOBİ'ler için sesli toplantı

KOBİ'ler için sade, verisi Türkiye'de kalabilen bir iş toplantısı platformu. İlk sürüm **ses + ekran paylaşımı** sunar; kamera görüntüsü sonraki sürümde gelecek.

| Parça | Klasör | Teknoloji |
|---|---|---|
| Web uygulaması + API | `apps/web` | Next.js 16, LiveKit React bileşenleri, Better Auth, Drizzle + PostgreSQL, Tailwind |
| Mobil uygulama (Android + iOS) | `apps/mobile` | Expo 58, `@livekit/react-native` |
| Ortak kod (plan sınırları, oda kodu) | `packages/shared` | TypeScript |
| Sunucu kurulumu | `deploy` | Docker Compose, Caddy (otomatik SSL), LiveKit |

## İlk sürümde neler var

- Hesap açma ve giriş: e-posta + şifre; Google, Microsoft, Apple, Facebook, LinkedIn, GitHub (anahtarı girilenler görünür)
- **Bireysel** kullanım (şirket kurmadan kişisel oda) ya da **şirket** alanı; ikisi birden de olabilir
- Şirkete davet linkiyle ekip üyesi ekleme
- Oda linki (`/t/abc-defg-hjk`) moderatör yenileyene kadar geçerli; moderatör toplantı içinden linki kopyalar ya da yeniler, eski link çalışmaz, süren toplantı bölünmez
- **Misafirler hesap açmadan** linkten katılır (tarayıcı ya da mobil uygulama)
- Ses (yankı engelleme, gürültü bastırma açık), konuşanı gösteren halka
- **Ekran paylaşımı yalnızca masaüstü tarayıcıdan**; telefon ve mobil uygulama paylaşılan ekranı izler. Aynı anda tek kişi paylaşabilir.
- Toplantı içi sohbet (kaydedilmez), el kaldırma
- Moderatör araçları: ekip üyeleri başkasını sessize alabilir, paylaşımını durdurabilir, toplantıdan çıkarabilir
- Ücretsiz ve premium plan sınırları:

| | Ücretsiz | Premium |
|---|---|---|
| Toplantı süresi | 60 dk (geri sayım gösterilir, süre dolunca kapanır) | Sınırsız |
| Toplantı başına kişi | 10 | 50 |
| Şirket üyesi | 3 | Sınırsız |

Sınırlar tek bir yerde tanımlı: `packages/shared/src/plans.ts`.

## Moderatör yetkileri

Toplantıda sağ üstteki **Yönetim** düğmesi ve kişi listesindeki **Yönet** menüsü:

- Herkesin sesini kapat, tek kişinin sesini kapat
- Kapıyı kilitle (yeni misafir giremez; moderatör linki girer)
- Sadece söz verdiğim konuşsun: misafir "Söz iste"ye basar, moderatör "Söz ver" der
- Gelenler sessiz girsin
- Misafirlerin yazışmasını ve ekran paylaşımını aç/kapat
- Birini moderatör yap ya da moderatörlükten çıkar, elini indir, ekran paylaşımını durdur
- Toplantıdan çıkar, toplantıyı herkes için bitir

Ayarlar LiveKit oda bilgisinde (metadata) tutulur; veritabanı değişmez. Yetkiler sunucuda (`/api/moderate`) toplantı jetonu ve LiveKit'teki rol ile denetlenir.

## Toplantı kaydı ve planlı toplantı

- Moderatör toplantıda **Yönetim → Kaydı başlat / Kaydı durdur** der. Kayıt sürerken herkes üstte kırmızı **KAYIT** işaretini görür.
- Panelde **Planlı toplantılar**: tarih ve saat seçilir. Saati gelince (3 saat içinde) biri odaya girdiğinde kayıt kendiliğinden başlar.
- Kayıtlar panelde **Kayıtlar** bölümünde izlenir, indirilir, silinir. Yalnız o alanın üyeleri erişir.
- Sunucuda `egress` (LiveKit kayıt servisi) ve `redis` çalışır; dosyalar `recordings` biriminde MP4 olarak durur (720p, 15 kare/sn).

## E-posta (şifremi unuttum, e-posta doğrulama)

`.env` içinde `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` doldurulunca "Şifremi unuttum" bağlantısı ve doğrulama uyarısı görünür. Boşsa bu ekranlar gizlenir.

## Sosyal giriş anahtarları

Her sağlayıcıda bir "OAuth uygulaması" oluşturup Client ID ve Client Secret'ı `deploy/.env` dosyasına yazın, sonra `docker compose up -d web`. Geri dönüş (redirect) adresi: `https://ALAN_ADI/api/auth/callback/<sağlayıcı>`.

| Sağlayıcı | Nereden | Geri dönüş adresi sonu |
|---|---|---|
| Google | [Google Cloud Console > Kimlik bilgileri](https://console.cloud.google.com/apis/credentials) (OAuth istemci kimliği, Web uygulaması) | `/api/auth/callback/google` |
| Microsoft | [Azure > Uygulama kayıtları](https://portal.azure.com/#view/Microsoft_AAD_RegisteredApps/ApplicationsListBlade) (hesap türü: herhangi bir kuruluş + kişisel) | `/api/auth/callback/microsoft` |
| Apple | [Apple Developer > Identifiers](https://developer.apple.com/account/resources/identifiers/list/serviceId) (Services ID; secret bir JWT'dir, Better Auth belgesine bakın) | `/api/auth/callback/apple` |
| Facebook | [Meta for Developers](https://developers.facebook.com/apps/) (Facebook Login) | `/api/auth/callback/facebook` |
| LinkedIn | [LinkedIn Developers](https://www.linkedin.com/developers/apps) (Sign In with LinkedIn using OpenID Connect) | `/api/auth/callback/linkedin` |
| GitHub | [GitHub > Developer settings > OAuth Apps](https://github.com/settings/developers) | `/api/auth/callback/github` |

## Henüz olmayanlar (sıradaki işler)

1. **Online ödeme (iyzico).** Şimdilik premium elle açılır:
   ```sql
   UPDATE workspace SET plan = 'premium' WHERE name = 'Şirket Adı';
   ```
2. Mobil uygulamada giriş yapma (şimdilik mobilde herkes misafir olarak katılır, moderatör araçları web'de).
3. Kamera görüntüsü, kayıt, Türkçe yapay zekâ özeti, takvim entegrasyonu, mobilden ekran paylaşımı.
4. E-posta doğrulama ve şifre sıfırlama (bir e-posta servisi gerekiyor).
5. KVKK metinleri: `/gizlilik` sayfası taslaktır, yayından önce avukata gösterilmeli.

## Bilgisayarında çalıştırma

Gerekenler: Node.js 22, pnpm 10, Docker.

```bash
pnpm install

# Veritabanı ve LiveKit (geliştirme modu, anahtarlar: devkey / secret)
docker run -d --name pg -p 5432:5432 -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=toplanti postgres:17-alpine
docker run -d --name lk -p 7880:7880 -p 7881:7881 -p 7882:7882/udp livekit/livekit-server:v1.14 --dev --bind 0.0.0.0

cd apps/web
cp .env.example .env.local
pnpm db:migrate
pnpm dev            # http://localhost:3000
```

### Testler

```bash
pnpm --filter @kobi/shared test   # birim testleri (plan sınırları, oda kodu)
pnpm -r typecheck                 # web + mobil + ortak tip kontrolü
cd apps/web && pnpm test:e2e      # gerçek tarayıcıyla uçtan uca testler (sunucu açıkken)
```

Uçtan uca testler iki ayrı tarayıcıyla (moderatör + misafir) gerçek bir LiveKit sunucusuna bağlanır ve şunları doğrular: iki tarafta da ses çalıyor, sohbet iletiliyor, el kaldırma görünüyor, ekran paylaşımı karşı tarafa görüntü olarak ulaşıyor, telefon tarayıcısında paylaş düğmesi yok ama izleme var, moderatör sessize alıp çıkarabiliyor, misafir moderasyon yapamıyor, davet linki ve 3 üye sınırı çalışıyor. GitHub Actions her gönderimde bunları çalıştırır (`.github/workflows/ci.yml`).

### Mobil uygulama

Mobil uygulama WebRTC kullandığı için **Expo Go ile çalışmaz**, geliştirme derlemesi gerekir:

```bash
cd apps/mobile
# Telefonun bilgisayara ulaşabileceği adres (aynı Wi-Fi'deki yerel IP)
echo "EXPO_PUBLIC_API_URL=http://192.168.1.20:3000" > .env
npx expo run:android      # Android Studio gerekir
npx expo run:ios          # macOS + Xcode gerekir
```

Geliştirmede LiveKit adresi de telefondan erişilebilir olmalı: `apps/web/.env.local` içinde `NEXT_PUBLIC_LIVEKIT_URL=ws://192.168.1.20:7880` yapın.
Mağazalara göndermek için EAS Build kullanılabilir (`npx eas build`); Apple Developer (yıllık) ve Google Play (tek seferlik) hesabı gerekir.

## Sunucuya kurulum (Türkiye'de bir VPS)

Önerilen: 4 vCPU / 8 GB RAM, sınırsız trafikli bir Türkiye VPS'i, Ubuntu 24.04, Docker kurulu. İki alan adı gerekir, ikisi de sunucunun IP'sine yönlenmeli:

- `toplanti.ornek.com.tr` → web uygulaması
- `lk.toplanti.ornek.com.tr` → LiveKit

Güvenlik duvarında açılacak portlar: **80, 443 (TCP)**, **7881 (TCP)**, **50000–60000 (UDP)**.

```bash
git clone https://github.com/kadirozgen/Ses-toplant-.git toplanti && cd toplanti/deploy
cp .env.example .env
nano .env          # alan adlarını yazın, gizli değerleri `openssl rand -base64 32` ile üretin
docker compose up -d --build
```

Caddy SSL sertifikalarını otomatik alır. `cron` servisi her dakika süresi dolan ücretsiz toplantıları kapatır. Veritabanı yedeği için:

```bash
docker compose exec postgres pg_dump -U toplanti toplanti > yedek-$(date +%F).sql
```

Kurumsal ağlarda UDP kapalıysa bağlantı için TURN gerekir; `deploy/livekit.yaml` içindeki açıklamaya bakın.

## Mimari notlar

- Oda linki kalıcıdır; LiveKit'te oda ilk katılımcı girince açılır, son kişi çıktıktan 5 dakika sonra kapanır.
- Toplantı süresi LiveKit odasının açılış zamanından hesaplanır. Süre dolunca istemci toplantıyı kapatır, sunucuda da `/api/cron/enforce` odayı siler.
- Kişi sınırı hem API'de kontrol edilir hem de LiveKit odasına `maxParticipants` olarak yazılır.
- Token'larda kamera yayını yetkisi yoktur (yalnızca mikrofon ve ekran).
- Ekip üyeleri toplantıda "moderatör", linkle gelenler "misafir"dir. Moderasyon istekleri sunucuda üyelik kontrolünden geçer.
