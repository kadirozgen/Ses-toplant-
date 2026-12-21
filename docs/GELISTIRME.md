# Geliştirme

Gerekenler: Node.js 22, pnpm 10, Docker.

## Çalıştırma

```bash
pnpm install

# Veritabanı, Redis ve LiveKit (geliştirme modu, anahtarlar: devkey / secret)
docker run -d --name pg -p 5432:5432 -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=toplanti postgres:17-alpine
docker run -d --name rds --network host redis:7-alpine redis-server --port 6390
docker run -d --name lk --network host livekit/livekit-server:v1.14 --dev --bind 0.0.0.0 --redis-host 127.0.0.1:6390

cd apps/web
cp .env.example .env.local
pnpm db:migrate
pnpm dev            # http://localhost:3000
```

Kayıt özelliğini denemek için egress de gerekir; ayarlar için `.github/workflows/ci.yml` dosyasındaki egress adımına bakın.

## Testler

```bash
pnpm --filter @kobi/shared test   # birim testleri (plan sınırları, oda kodu, moderasyon izinleri)
pnpm typecheck                    # web + mobil + ortak tip kontrolü
cd apps/web && pnpm test:e2e      # gerçek tarayıcıyla uçtan uca testler (sunucu açıkken)
```

Uçtan uca testler moderatör ve misafir için ayrı tarayıcılar açıp gerçek LiveKit sunucusuna bağlanır: ses, kamera, ekran paylaşımı, sohbet, moderatör yetkileri, bekleme odası (referans ve yazışma dahil), kayıt, planlı toplantı, davetiye, WhatsApp paylaşımı, yasal sayfalar. GitHub Actions her gönderimde bunları çalıştırır.

Test dosyaları: `apps/web/e2e/*.spec.ts`. Ekran görüntüleri `apps/web/e2e-screens/` klasörüne yazılır (depoya girmez).

## Veritabanı değişikliği

1. `apps/web/src/lib/db/schema.ts` dosyasını düzenleyin.
2. `cd apps/web && pnpm db:generate` ile göç dosyası üretin, anlamlı bir ad verin (`drizzle/meta/_journal.json` içindeki adı da değiştirin).
3. Göç yalnız ekleme yapmalı (yeni tablo / sütun). Sütun silmek ya da yeniden adlandırmak canlı veriyi bozar.

## Mobil uygulama

Mobil uygulama WebRTC kullandığı için **Expo Go ile çalışmaz**, geliştirme derlemesi gerekir:

```bash
cd apps/mobile
echo "EXPO_PUBLIC_API_URL=http://192.168.1.20:3000" > .env   # bilgisayarın yerel IP'si
npx expo run:android      # Android Studio gerekir
npx expo run:ios          # macOS + Xcode gerekir
```

Geliştirmede LiveKit adresi de telefondan erişilebilir olmalı: `apps/web/.env.local` içinde `NEXT_PUBLIC_LIVEKIT_URL=ws://192.168.1.20:7880`.

## Bilinen tuzaklar
- React sürümü kökteki `pnpm.overrides` ile 19.3.0'a sabittir; web ve mobil aynı React'i kullanmazsa mobilde "iki React" hatası çıkar.
- Next.js 16 önceki sürümlerden farklıdır; kod yazmadan önce `apps/web/AGENTS.md` notunu okuyun.
