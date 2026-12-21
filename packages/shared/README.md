# packages/shared — Ortak kod

Web ve mobil uygulamanın birlikte kullandığı kurallar. Bir kural değişecekse yalnız burada değişir.

| Dosya | İçerik |
|---|---|
| `src/plans.ts` | Ücretsiz / Premium sınırları, katılım kontrolü |
| `src/room.ts` | Oda kodu biçimi, API yanıt türleri, hata mesajları |
| `src/moderation.ts` | Oda ayarları ve kimin neyi yapabileceği (`permissionsFor`) |

Testler: `pnpm --filter @kobi/shared test`
