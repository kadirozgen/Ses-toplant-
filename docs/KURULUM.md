# Sunucuya kurulum

## Gerekenler
- 4 vCPU / 8 GB RAM, Ubuntu 24.04, Docker kurulu bir sunucu
- İki alan adı, ikisi de sunucuya yönlenmiş:
  - `toplanti.ornek.com.tr` → web
  - `lk-toplanti.ornek.com.tr` → LiveKit (Cloudflare kullanıyorsanız **tek seviyeli** alt alan seçin: ücretsiz sertifika `lk.toplanti...` gibi iki seviyeyi kapsamaz)
- Açık portlar: **80, 443 (TCP)**, **7881 (TCP)**, **50000–60000 (UDP)**

## İlk kurulum

```bash
git clone https://github.com/kadirozgen/Ses-toplant-.git toplanti && cd toplanti/deploy
cp .env.example .env
nano .env          # alan adları; gizli değerleri `openssl rand -base64 32` ile sunucuda üretin
docker compose up -d --build
```

Caddy SSL sertifikalarını kendisi alır. Sunucuda başka bir web sunucusu (ör. LiteSpeed, Nginx) 80/443'ü kullanıyorsa Caddy'yi kapatıp web'i (`127.0.0.1:3010`) ve LiveKit'i (`127.0.0.1:7880`, WebSocket dahil) o sunucunun ters vekiliyle yayınlayın.

## Güncelleme

```bash
cd toplanti
docker compose -f deploy/docker-compose.yml exec postgres pg_dump -U toplanti toplanti > ~/yedek-$(date +%F-%H%M).sql   # ÖNCE YEDEK
git pull
cd deploy && docker compose up -d --build
```

Veritabanı göçlerini `migrate` servisi web başlamadan önce kendiliğinden uygular. `NEXT_PUBLIC_LIVEKIT_URL` derleme sırasında koda gömülür: alan adı değişirse `--build` şarttır.

## Yedek ve geri yükleme

```bash
docker compose exec postgres pg_dump -U toplanti toplanti > yedek.sql          # yedek
docker compose exec -T postgres psql -U toplanti toplanti < yedek.sql          # geri yükleme
```

Kayıt dosyaları `recordings` Docker biriminde durur; onları da ayrıca yedekleyin.

## E-posta

`.env` içinde `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` doldurulunca "Şifremi unuttum" ve e-posta doğrulama görünür. Boşsa bu ekranlar gizlenir. İki yol:
1. Gmail uygulama şifresi: `SMTP_HOST=smtp.gmail.com`, `SMTP_PORT=587`.
2. Sunucunun kendi posta kapsayıcısı: `docker compose --profile mail up -d` (alt alan için SPF/DKIM/DMARC DNS kayıtları gerekir; `docker-compose.yml` içindeki açıklamaya bakın).

## Kurumsal ağlar
UDP kapalı ağlarda bağlantı için TURN gerekir; `deploy/livekit.yaml` içindeki açıklamaya bakın.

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

