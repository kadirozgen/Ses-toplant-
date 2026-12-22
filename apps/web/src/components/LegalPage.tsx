import { Logo } from "@/components/Logo";
import { SiteFooter } from "@/components/SiteFooter";

export const LEGAL_UPDATED = "22 Aralık 2026";

/** Yasal sayfalar için ortak, okunaklı düzen */
export function LegalPage({ title, draft = true, children }: { title: string; draft?: boolean; children: React.ReactNode }) {
  return (
    <>
      <main className="mx-auto max-w-3xl px-5 py-12">
        <Logo />
        <article className="card mt-8 space-y-6 leading-relaxed text-slate-700">
          <header className="space-y-2">
            <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
            <p className="text-sm text-slate-500">Son güncelleme: {LEGAL_UPDATED}</p>
            {draft && (
              <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">Bu metin taslaktır. Yayından önce bir avukat tarafından gözden geçirilmelidir.</p>
            )}
          </header>
          {children}
        </article>
      </main>
      <SiteFooter />
    </>
  );
}

export function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-2">
      <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
      {children}
    </section>
  );
}
