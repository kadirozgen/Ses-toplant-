# Mimari

```
Tarayıcı / Mobil ──HTTPS──► Cloudflare ──► Web (Next.js, :3010) ──► PostgreSQL
        │                                        │
        └──WSS + UDP (ses/görüntü)──► LiveKit ◄──┘ (oda, jeton, moderasyon)
                                          │
                                       Egress ──► kayıt dosyaları (MP4)
                                          │
                                        Redis
```

## Parçalar
- **Web (`apps/web`)**: sayfalar ve API aynı Next.js uygulamasında. Giriş Better Auth ile, veritabanı Drizzle ORM ile.
- **LiveKit**: ses, görüntü ve ekran paylaşımını taşır (WebRTC). Oda ilk kişi girince açılır, son kişi çıktıktan 5 dakika sonra kapanır.
- **Egress**: LiveKit'in kayıt servisi. Toplantıyı 720p MP4 olarak kaydeder.
- **PostgreSQL**: kullanıcılar, şirketler, odalar, planlı toplantılar, kayıt listesi, bekleme odası istekleri, oda belgeleri.

## Önemli kararlar
- **Oda ayarları** (kilit, söz, misafir izinleri) veritabanında değil, LiveKit oda bilgisinde (metadata) tutulur; toplantı bitince sıfırlanır.
- **Yetki** her istekte sunucuda denetlenir. Moderatör işlemleri `/api/moderate` üzerinden, toplantı jetonuyla yapılır. İzin kuralları tek yerde: `packages/shared/src/moderation.ts`.
- **Kim moderatör?** Şirket üyeleri ve moderatör linkiyle gelenler. Diğer herkes misafirdir.
- **Bekleme odası**: misafirin isteği `lobby_request` tablosunda durur; kabul edilen misafire bir geçiş (`room_pass`) verilir, böylece bir daha beklemez.
- **Süre ve kişi sınırı** hem API'de hem LiveKit odasında uygulanır; `/api/cron/enforce` süresi dolan odaları kapatır ve planlı kayıtları başlatır.
- **Zaman**: planlı toplantı saatleri Türkiye saatiyle (UTC+3) girilir.

## Veritabanı değişiklikleri
Göç dosyaları `apps/web/drizzle/` içindedir ve yalnız ekleme yapar. Canlıda gerçek kullanıcılar var: tabloyu silen ya da veriyi bozan göç yazılmaz, her kurulumdan önce yedek alınır.
