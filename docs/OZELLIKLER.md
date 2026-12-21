# Özellikler

## Giriş ve hesap
- E-posta + şifre ile kayıt; Google, Microsoft, Apple, Facebook, LinkedIn, GitHub ile giriş (anahtarı tanımlananların düğmesi görünür).
- Bireysel kullanım (kişisel oda) ya da şirket alanı; şirkete davet linkiyle üye eklenir.
- Şifremi unuttum ve e-posta doğrulama (e-posta sunucusu tanımlanınca görünür).

## Toplantı
- Kalıcı oda linki (`/t/abc-defg-hjk`). Misafirler hesap açmadan linkle girer.
- Ses (yankı ve gürültü engelleme), kamera, ekran paylaşımı (yalnız bilgisayar tarayıcısından), sohbet, söz isteme.
- Toplantı linkini kopyalama ya da **WhatsApp ile gönderme** (sohbet, davet linki, panel, davetiye).
- Uygulama indirmeden tarayıcıdan çalışır; "Uygulamayı yükle" ile telefonun ana ekranına eklenir (PWA).

## Bekleme odası
- Misafir, moderatör kabul edene kadar bekler. Bir kez kabul edilen aynı tarayıcıdan bir daha beklemez.
- Misafir isterse "Kimin referansıyla geliyorsunuz?" alanını doldurur; moderatör bunu görür.
- Moderatör girmeden önce soru sorabilir, misafir yanıtlar; sonra kabul ya da reddeder.

## Moderatör yetkileri
Sağ üstteki **Yönetim** düğmesi ve kişi listesindeki **Yönet** menüsü:
- Herkesin ya da bir kişinin sesini / kamerasını kapatma (kamerayı kapatma yetkisi daima moderatördedir)
- Kapıyı kilitleme, sadece söz verilenin konuşması, gelenlerin sessiz girmesi
- Misafirlerin yazışmasını, kamerasını, ekran paylaşımını açıp kapatma
- Moderatör yapma / çıkarma, toplantıdan çıkarma, toplantıyı herkes için bitirme
- Moderatör linki: bu linkle gelen moderatör olur
- Odaya PDF, resim, ofis dosyası ya da yazı bırakma; katılımcılar görür ve indirir

## Kayıt ve planlı toplantı
- Kaydı yalnız moderatör başlatır ve durdurur; kayıt sürerken herkes **KAYIT** işaretini görür.
- Planlı toplantı: saat gelince biri odaya girdiğinde kayıt kendiliğinden başlar.
- Davetiye sayfası: Google Takvim'e ya da telefon takvimine ekleme (15 dakika önce hatırlatma).
- Kayıtlar panelde izlenir, indirilir, silinir.

## Planlar

| | Ücretsiz | Premium |
|---|---|---|
| Toplantı süresi | 60 dk | Sınırsız |
| Toplantı başına kişi | 10 | 50 |
| Şirket üyesi | 3 | Sınırsız |

Sınırlar tek yerde tanımlı: `packages/shared/src/plans.ts`. Online ödeme henüz yok; premium şimdilik elle açılır.

## Henüz olmayanlar
- Online ödeme (iyzico) — beklemede
- E-posta gönderimi (sunucu ayarı bekleniyor)
- Uygulama mağazalarında yayın — beklemede
- Mobil uygulamada giriş ve moderatör araçları
- Kayıtları belli süre sonra kendiliğinden silme
