# deploy — Sunucu kurulum dosyaları

| Dosya | İçerik |
|---|---|
| `docker-compose.yml` | Tüm servisler: postgres, migrate, web, livekit, redis, egress, cron, caddy, isteğe bağlı mail |
| `livekit.yaml` | LiveKit ayarları (portlar, redis, TURN) |
| `Caddyfile` | Caddy ters vekil + otomatik SSL (sunucuda başka web sunucusu yoksa) |
| `.env.example` | Doldurulacak ayarlar; gerçek `.env` depoya girmez |

Kurulum, güncelleme ve yedek: [docs/KURULUM.md](../docs/KURULUM.md).
