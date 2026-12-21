import type { MetadataRoute } from "next";
import { siteOrigin } from "@/lib/origin";

// Alan adı çalışma anında belli olur
export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = await siteOrigin();
  return ["", "/kayit", "/giris", "/premium", "/gizlilik", "/cerez-politikasi", "/kullanim-kosullari", "/erisilebilirlik", "/iletisim"].map((p) => ({
    url: `${base}${p}`,
    changeFrequency: "monthly",
  }));
}
