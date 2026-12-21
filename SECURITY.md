# Güvenlik politikası

## Açık bildirme
Bir güvenlik açığı bulduysanız lütfen **herkese açık issue açmayın**. GitHub'ın gizli bildirim formunu kullanın:
https://github.com/kadirozgen/Ses-toplant-/security/advisories/new

Bildirimde şunları yazın: açığın yeri, nasıl tekrarlanacağı, olası etkisi. 5 iş günü içinde dönüş yapılır, düzeltme yayınlanınca size teşekkür edilir.

## Kapsam
- https://toplanti.isindijitali.com.tr ve bu depodaki kod
- Kapsam dışı: hizmet engelleme (DoS) denemeleri, başkalarının hesabına ya da verisine erişim, sosyal mühendislik

## Uyguladığımız önlemler
- Tüm trafik HTTPS; şifreler özetlenerek saklanır (Better Auth)
- Her yetki sunucuda denetlenir; toplantı jetonları kısa ömürlüdür
- Giriş ve kayıtta hız sınırı
- Gizli değerler depoda tutulmaz (`.env` dosyaları `.gitignore` içinde)
- Her kurulumdan önce veritabanı yedeği
