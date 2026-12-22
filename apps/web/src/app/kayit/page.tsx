import { redirect } from "next/navigation";

/** Kayıt artık giriş sayfasında; eski bağlantılar buraya gelmeye devam eder. */
export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string | string[] }> }) {
  const { next } = await searchParams;
  redirect(typeof next === "string" ? `/giris?next=${encodeURIComponent(next)}` : "/giris");
}
