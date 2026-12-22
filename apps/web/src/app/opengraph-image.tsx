import { ImageResponse } from "next/og";
import { LOGO_FULL } from "@/lib/logo-svg";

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
          background: "white",
          color: "#1F2937",
          borderBottom: "24px solid #16A34A",
          fontFamily: "sans-serif",
        }}
      >
        {/* Logo yazıları çizim olduğu için ayrıca yazı tipi indirilmez */}
        <img src={`data:image/svg+xml;base64,${Buffer.from(LOGO_FULL).toString("base64")}`} width={1040} height={211} alt="" />
        <div style={{ marginTop: 48, fontSize: 60, fontWeight: 700, lineHeight: 1.15 }}>Linki gönderin, herkes tek tıkla girsin.</div>
        <div style={{ marginTop: 28, fontSize: 32, opacity: 0.85 }}>Sesli ve görüntülü toplantı · İndirmeden çalışır · Ücretsiz başlayın</div>
      </div>
    ),
    size,
  );
}
