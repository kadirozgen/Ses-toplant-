import { PLANS } from "@kobi/shared";
import { COMPANY } from "@/lib/company";
import { SITE_URL } from "@/lib/site";

/** Yapay zekâ arama motorları için sitenin özeti (llmstxt.org biçimi) */
export function GET() {
  const body = `# Online Sohbet Toplantı

> KOBİ'ler için Türkçe, sade online toplantı platformu. Misafirler uygulama indirmeden, gönderilen linke tıklayarak tarayıcıdan katılır. Sesli ve görüntülü görüşme, ekran paylaşımı, bekleme salonu, toplantı kaydı ve planlı toplantı sunar. Turkish-language, simple video meeting service for small businesses in Türkiye.

- Adres: ${SITE_URL}
- Hizmet sağlayıcı: ${COMPANY.name}, Alanya / Antalya, Türkiye
- Dil: Türkçe
- Veriler: Avrupa Birliği'nde (Almanya) işlenir; KVKK aydınlatma metni mevcuttur
- Ücretsiz plan: toplantı başına ${PLANS.free.maxMeetingMinutes} dakika, ${PLANS.free.maxParticipants} kişi, ${PLANS.free.maxMembers} ekip üyesi
- Premium plan: süre sınırı yok, ${PLANS.premium.maxParticipants} kişi (aylık ${PLANS.premium.monthlyPriceTry} TL, ödeme yakında)
- Sesli Sohbet plan: yalnız ses, moderatörler konuşur; ${PLANS.voice.maxParticipants} kişi, 5 saat (aylık ${PLANS.voice.monthlyPriceTry} TL, yakında)

## Özellikler
- Uygulama indirmeden tarayıcıdan katılım (bilgisayar, telefon, tablet); telefona "uygulama olarak yükle" seçeneği
- Toplantı linkini WhatsApp ile gönderme
- Bekleme salonu: moderatör kabul eder; misafir referans kişi yazabilir, moderatör girişten önce soru sorabilir
- Moderatör yetkileri: ses ve kamera kapatma, söz verme, kapıyı kilitleme, toplantıdan çıkarma
- Ekran paylaşımı, sohbet, söz isteme, salona belge bırakma
- Toplantı kaydı (yalnız moderatör), planlı toplantı ve takvime ekleme

## Sayfalar
- [Ana sayfa](${SITE_URL}/): tanıtım, fiyatlar, sık sorulanlar
- [Giriş ve ücretsiz kayıt](${SITE_URL}/giris)
- [Gizlilik ve KVKK](${SITE_URL}/gizlilik)
- [Kullanım koşulları](${SITE_URL}/kullanim-kosullari)
- [İletişim ve künye](${SITE_URL}/iletisim)
`;
  return new Response(body, { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=3600" } });
}
