import type { MetadataRoute } from "next";
import { siteOrigin } from "@/lib/origin";

// Alan adı çalışma anında belli olur
export const dynamic = "force-dynamic";

/** Arama motorları yalnız genel sayfaları görsün; toplantı ve panel sayfaları dizine girmesin */
export default async function robots(): Promise<MetadataRoute.Robots> {
  const base = await siteOrigin();
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/panel", "/yonetim", "/t/", "/davet/", "/davetiye/", "/sifre-yenile"] },
    sitemap: `${base}/sitemap.xml`,
  };
}
