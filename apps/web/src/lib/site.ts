import { COMPANY } from "./company";

/** Sitenin herkese açık adresi (arama motorları, paylaşım kartları). Çalışma ortamı BETTER_AUTH_URL verirse o kullanılır. */
export const SITE_URL = (process.env.BETTER_AUTH_URL || `https://${COMPANY.domain}`).replace(/\/$/, "");

export const SITE_NAME = "Online Sohbet Toplantı";
export const SITE_TAGLINE = "Kolay sesli ve görüntülü toplantı";
export const SITE_DESCRIPTION =
  "KOBİ'ler için Türkçe, sade online toplantı. Linki WhatsApp'tan gönderin, misafirler uygulama indirmeden tek tıkla girsin. Sesli ve görüntülü görüşme, ekran paylaşımı, bekleme salonu, toplantı kaydı. Ücretsiz başlayın.";
export const SITE_KEYWORDS = [
  "online sohbet toplantı",
  "online toplantı",
  "görüntülü toplantı",
  "sesli toplantı",
  "toplantı uygulaması",
  "Zoom alternatifi",
  "Türkçe toplantı programı",
  "KOBİ toplantı",
  "ücretsiz görüntülü görüşme",
  "ekran paylaşımı",
  "uzaktan toplantı",
  "Alanya",
  "Antalya",
];
