# Katkı kuralları

## Temel ilke
Kullanıcılar yalnızca okuma yazma bilen kişiler. Her ekran **sade** olmalı: büyük, üzerinde yazı olan düğmeler, az seçenek, günlük Türkçe. Yeni bir özellik eklerken "bunu ilk kez gören biri anlar mı?" diye sorun.

## Çalışma şekli
1. Değişikliği küçük ve tek konulu tutun.
2. Gönderimden önce:
   ```bash
   pnpm typecheck
   pnpm --filter @kobi/shared test
   cd apps/web && pnpm test:e2e
   ```
3. Yeni özellik = yeni ya da güncellenmiş uçtan uca test (`apps/web/e2e/`).
4. Kullanıcıya görünen değişiklikleri `CHANGELOG.md` dosyasına "Yayınlanmamış" altına yazın.

## Kod kuralları
- TypeScript, katı mod. Arayüz metinleri Türkçe; kod adları İngilizce olabilir.
- Yetki kuralları yalnız `packages/shared/src/moderation.ts` içinde; sınırlar yalnız `packages/shared/src/plans.ts` içinde.
- Veritabanı göçleri yalnız ekleme yapar (bkz. `docs/GELISTIRME.md`).
- Kişisel veri ekleyen her değişiklik `docs/VERI-KORUMA.md` envanterine ve `/gizlilik` sayfasına işlenir.
- Gizli değer (şifre, anahtar) asla depoya yazılmaz.

## Commit mesajları
Türkçe, kısa, ne yapıldığını anlatan bir cümle. Örnek: `Bekleme odası: referans kişi adı`.
