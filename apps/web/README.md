# apps/web — Web sitesi ve API

Next.js 16 (App Router). Hem sayfalar hem API burada.

```
src/
├── app/                 Sayfalar ve API uçları (klasör adı = adres)
│   ├── page.tsx           Ana sayfa
│   ├── t/[code]/          Toplantı sayfası
│   ├── panel/             Kullanıcı paneli (odalar, planlı toplantılar, kayıtlar)
│   ├── davetiye/[id]/     Planlı toplantı davetiyesi
│   ├── giris, kayit, sifremi-unuttum, sifre-yenile
│   ├── gizlilik, cerez-politikasi, kullanim-kosullari, erisilebilirlik, iletisim   Yasal sayfalar
│   └── api/               Sunucu uçları (join, moderate, lobby, recording, room-docs, cron ...)
├── components/          Ortak arayüz parçaları
│   └── meeting/           Toplantı ekranı (kontrol çubuğu, kişi listesi, bekleme odası, belgeler)
└── lib/                 Sunucu mantığı
    ├── db/schema.ts       Veritabanı tabloları
    ├── auth.ts            Giriş (Better Auth)
    ├── join.ts            Toplantıya katılım kuralları
    ├── lobby.ts           Bekleme odası
    ├── moderation.ts      Moderatör işlemleri
    ├── recording.ts       Kayıt (LiveKit Egress)
    └── meetings.ts        Planlı toplantı, davetiye, takvim
drizzle/                 Veritabanı göç dosyaları (yalnız ekleme)
e2e/                     Uçtan uca testler (Playwright)
public/                  Simgeler, service worker, .well-known/security.txt
```

Komutlar: `pnpm dev`, `pnpm build`, `pnpm typecheck`, `pnpm test:e2e`, `pnpm db:generate`, `pnpm db:migrate`.
Ayarlar: `.env.example`. Ayrıntılı geliştirme rehberi: [docs/GELISTIRME.md](../../docs/GELISTIRME.md).
