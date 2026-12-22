import { ImageResponse } from "next/og";

export const alt = "Online Sohbet Toplantı · Kolay sesli ve görüntülü toplantı";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** WhatsApp, Facebook, LinkedIn paylaşımlarında görünen kart */
export default function OgImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "80px",
          background: "linear-gradient(135deg, #062e26 0%, #0b8668 100%)",
          color: "white",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
          <div style={{ width: 96, height: 96, borderRadius: 28, background: "white", display: "flex", alignItems: "center", justifyContent: "center" }}>
            {/* Mikrofon simgesi (emoji dış kaynaktan yazı tipi indirmeye çalışır, o yüzden SVG) */}
            <svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="#0b8668" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="9" y="2" width="6" height="12" rx="3" />
              <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
              <line x1="12" y1="19" x2="12" y2="22" />
            </svg>
          </div>
          <div style={{ fontSize: 64, fontWeight: 700 }}>Online Sohbet Toplantı</div>
        </div>
        <div style={{ marginTop: 48, fontSize: 60, fontWeight: 700, lineHeight: 1.15 }}>Linki gönderin, herkes tek tıkla girsin.</div>
        <div style={{ marginTop: 28, fontSize: 32, opacity: 0.85 }}>Sesli ve görüntülü toplantı · İndirmeden çalışır · Ücretsiz başlayın</div>
      </div>
    ),
    size,
  );
}
