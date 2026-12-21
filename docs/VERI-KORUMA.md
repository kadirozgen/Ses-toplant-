# Veri koruma (KVKK ve GDPR)

Bu belge, KVKK md. 16 (VERBİS) ve GDPR md. 30 (işleme faaliyetleri kaydı) için temel envanterdir. Kullanıcıya yönelik metin sitedeki `/gizlilik` ve `/cerez-politikasi` sayfalarıdır.

## Veri envanteri

| Veri | Kimden | Nerede | Amaç | Hukuki sebep | Saklama |
|---|---|---|---|---|---|
| Ad, e-posta, şifre özeti | Hesap açan | PostgreSQL `user`, `account` | Hesap ve giriş | Sözleşmenin ifası | Hesap silinene kadar |
| Oturum, IP, tarayıcı | Giriş yapan | PostgreSQL `session` | Güvenlik | Meşru menfaat | Oturum süresi (7 gün) |
| Şirket ve üyelik | Hesap açan | `workspace`, `workspace_member` | Ekip yönetimi | Sözleşmenin ifası | Alan silinene kadar |
| Misafir adı, referans adı, bekleme yazışması | Misafir | `lobby_request` | Moderatörün girişe karar vermesi | Meşru menfaat | 30 dk geçerli; kayıt alan silinene kadar (temizlik görevi eklenecek) |
| Bekleme geçişi | Misafir | `room_pass` + misafirin tarayıcısı | Bir kez kabul edileni tekrar bekletmemek | Meşru menfaat | Oda silinene kadar |
| Ses, görüntü, ekran | Katılımcılar | LiveKit (yalnız aktarım) | Toplantı | Sözleşmenin ifası | **Saklanmaz** |
| Sohbet mesajları | Katılımcılar | LiveKit (yalnız aktarım) | Toplantı | Sözleşmenin ifası | **Saklanmaz** |
| Toplantı kaydı (MP4) | Katılımcılar | `recordings` birimi | Moderatörün isteği | Açık bilgilendirme + meşru menfaat (avukat görüşü alınmalı) | Alan silene kadar |
| Odaya bırakılan belgeler | Moderatör | `room_document` + dosya | Toplantı | Sözleşmenin ifası | Moderatör silene kadar |
| Ziyaret istatistiği (_ga çerezleri) | Ziyaretçi, izin verirse | Google Analytics | Siteyi geliştirmek | Açık rıza (çerez izni kutusu) | En fazla 2 yıl |
| Planlı toplantı | Üyeler | `scheduled_meeting` | Davet ve otomatik kayıt | Sözleşmenin ifası | Silinene kadar |

## Yurt dışı aktarım
Sunucu Almanya'da (Contabo GmbH, AB). KVKK md. 9 (2024 değişikliği) uyarınca düzenli aktarım için:
- [ ] Contabo ile Kurul'un **standart sözleşmesi** imzalanmalı ve imzadan sonra **5 iş günü** içinde Kurul'a bildirilmeli.
- Açık rıza, düzenli aktarım için doğru dayanak değildir.

## Alt işleyenler
| Kim | Ne için | Yer |
|---|---|---|
| Contabo GmbH | Sunucu barındırma | Almanya |
| Cloudflare, Inc. | DNS, SSL, saldırı koruması | Küresel (AB veri merkezleri dahil) |
| Google (Analytics) | Ziyaret istatistiği, yalnız çerez izni verilirse; toplantı ve panel sayfalarında yok | ABD/AB |
| Google (Gmail SMTP) | Şifre sıfırlama ve doğrulama e-postası | ABD/AB |

## Yapılacaklar
- [x] Veri sorumlusunun unvanı, adresi, vergi bilgisi (`apps/web/src/lib/company.ts`)
- [x] MERSİS ve ticaret sicil numarası
- [ ] Avukat onayı (aydınlatma metni, kayıt bilgilendirmesi, kullanım koşulları)
- [ ] VERBİS kaydı gerekip gerekmediğinin kontrolü
- [ ] Kayıtlar ve bekleme odası verisi için otomatik silme süresi
- [ ] Hesabı kendi kendine silme düğmesi (GDPR md. 17)
