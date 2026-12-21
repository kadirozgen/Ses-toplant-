# apps/mobile — Android ve iOS uygulaması

Expo 58 + `@livekit/react-native`. Şimdilik misafir olarak toplantıya katılmayı sağlar (bekleme odası dahil). Giriş ve moderatör araçları web'dedir.

```
App.tsx              Ekranlar arası geçiş
src/
├── JoinScreen.tsx   Kod/link ve ad girme
├── RoomScreen.tsx   Toplantı ekranı
├── api.ts           Web API'sine istekler (katılım, bekleme odası)
├── config.ts        Sunucu adresi (EXPO_PUBLIC_API_URL)
└── theme.ts         Renkler
```

**Expo Go ile çalışmaz**, geliştirme derlemesi gerekir: [docs/GELISTIRME.md](../../docs/GELISTIRME.md#mobil-uygulama). Mağaza yayını şimdilik beklemede; site telefona "Uygulamayı yükle" ile eklenebilir.
