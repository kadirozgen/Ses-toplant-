// Online Sohbet Toplantı: ana ekrana eklenebilmesi için basit hizmet çalışanı.
// Yalnız sayfa açılışlarını izler; internet yoksa kısa bir uyarı gösterir. Başka hiçbir isteğe dokunmaz.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", (event) => {
  if (event.request.mode !== "navigate") return;
  event.respondWith(
    fetch(event.request).catch(
      () =>
        new Response(
          '<!doctype html><html lang="tr"><meta name="viewport" content="width=device-width,initial-scale=1"><body style="font-family:sans-serif;background:#0b0f14;color:#fff;display:grid;place-items:center;height:100vh;margin:0;text-align:center"><div><h1>İnternet bağlantısı yok</h1><p>Bağlantı gelince sayfayı yenileyin.</p></div></body></html>',
          { headers: { "content-type": "text/html; charset=utf-8" } },
        ),
    ),
  );
});
