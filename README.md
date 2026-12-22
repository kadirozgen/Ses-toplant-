# Online Sohbet Toplantı

KOBİ'ler için sade, Türkçe, sesli ve görüntülü iş toplantısı platformu. Okuma yazma bilen herkesin rahat kullanması için büyük, yazılı düğmeler ve az seçenekle tasarlandı.

**Canlı:** https://toplanti.isindijitali.com.tr

## İçindekiler

| Belge | Ne anlatır |
|---|---|
| [docs/OZELLIKLER.md](docs/OZELLIKLER.md) | Kullanıcının gördüğü her özellik ve plan sınırları |
| [docs/MIMARI.md](docs/MIMARI.md) | Sistem nasıl çalışır, veri nerede durur |
| [docs/GELISTIRME.md](docs/GELISTIRME.md) | Bilgisayarda çalıştırma ve testler |
| [docs/KURULUM.md](docs/KURULUM.md) | Sunucuya kurulum, güncelleme, yedek, e-posta, sosyal giriş |
| [docs/VERI-KORUMA.md](docs/VERI-KORUMA.md) | KVKK ve GDPR: veri envanteri, saklama süreleri, yurt dışı aktarım |
| [CHANGELOG.md](CHANGELOG.md) | Sürüm geçmişi |
| [CONTRIBUTING.md](CONTRIBUTING.md) | Kod yazma kuralları |
| [SECURITY.md](SECURITY.md) | Güvenlik açığı bildirimi |

## Klasör yapısı

```
.
├── apps/
│   ├── web/          Web sitesi + API (Next.js)            → apps/web/README.md
│   └── mobile/       Android ve iOS uygulaması (Expo)       → apps/mobile/README.md
├── packages/
│   └── shared/       Web ve mobilin ortak kodu              → packages/shared/README.md
├── deploy/           Sunucu kurulum dosyaları (Docker)      → deploy/README.md
├── docs/             Belgeler
└── .github/          Otomatik testler (GitHub Actions)
```

## Hızlı başlangıç

```bash
pnpm install
# Postgres ve LiveKit'i başlatın: docs/GELISTIRME.md
cd apps/web && cp .env.example .env.local && pnpm db:migrate && pnpm dev
```

## Teknoloji

Next.js 16, React 19, LiveKit (ses, görüntü, kayıt), Better Auth (giriş), Drizzle ORM + PostgreSQL, Tailwind CSS, Expo (mobil), Playwright (uçtan uca testler), Docker Compose.

## Lisans

Henüz bir lisans seçilmedi. Kod sahibinin izni olmadan kopyalanamaz ve kullanılamaz.
