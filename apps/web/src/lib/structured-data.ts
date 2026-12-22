import { PLANS } from "@kobi/shared";
import { COMPANY } from "./company";
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "./site";

export const organizationLd = {
  "@type": "Organization",
  "@id": `${SITE_URL}/#organization`,
  name: COMPANY.name,
  url: SITE_URL,
  logo: `${SITE_URL}/icon-512.png`,
  email: COMPANY.email,
  taxID: COMPANY.taxNumber,
  address: {
    "@type": "PostalAddress",
    streetAddress: "Çıplaklı Mah. 1001 Sk. Ertekinler No:12 İç Kapı No:9",
    addressLocality: "Alanya",
    addressRegion: "Antalya",
    addressCountry: "TR",
  },
  areaServed: { "@type": "Country", name: "Türkiye" },
};

export function homeLd(faq: { q: string; a: string }[]) {
  return {
    "@context": "https://schema.org",
    "@graph": [
      organizationLd,
      {
        "@type": "WebSite",
        "@id": `${SITE_URL}/#website`,
        url: SITE_URL,
        name: SITE_NAME,
        inLanguage: "tr-TR",
        publisher: { "@id": `${SITE_URL}/#organization` },
      },
      {
        "@type": "SoftwareApplication",
        name: SITE_NAME,
        url: SITE_URL,
        description: SITE_DESCRIPTION,
        applicationCategory: "BusinessApplication",
        applicationSubCategory: "Video conferencing",
        operatingSystem: "Web, Android, iOS",
        inLanguage: "tr",
        isAccessibleForFree: true,
        offers: { "@type": "Offer", price: "0", priceCurrency: "TRY", description: `Ücretsiz: ${PLANS.free.maxMeetingMinutes} dakika, ${PLANS.free.maxParticipants} kişi` },
        featureList: [
          "Sesli ve görüntülü toplantı",
          "Uygulama indirmeden tarayıcıdan katılım",
          "Ekran paylaşımı",
          "Bekleme salonu ve moderatör onayı",
          "Toplantı kaydı ve planlı toplantı",
          "WhatsApp ile davet",
        ],
        publisher: { "@id": `${SITE_URL}/#organization` },
      },
      {
        "@type": "FAQPage",
        mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
      },
    ],
  };
}
