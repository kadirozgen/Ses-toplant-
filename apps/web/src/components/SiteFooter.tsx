import Link from "next/link";
import { ConsentSettingsLink } from "@/components/Analytics";

/** Her genel sayfanın altında: yasal sayfalar ve iletişim (AB ve KVKK beklentisi) */
export const LEGAL_LINKS = [
  { href: "/gizlilik", label: "Gizlilik ve KVKK" },
  { href: "/cerez-politikasi", label: "Çerez politikası" },
  { href: "/kullanim-kosullari", label: "Kullanım koşulları" },
  { href: "/erisilebilirlik", label: "Erişilebilirlik" },
  { href: "/iletisim", label: "İletişim ve künye" },
] as const;

export function SiteFooter({ dark = false }: { dark?: boolean }) {
  return (
    <footer className={`border-t py-8 text-center text-sm ${dark ? "border-white/5 text-slate-400" : "border-slate-200 text-slate-600"}`} data-testid="site-footer">
      <nav aria-label="Yasal bağlantılar" className="flex flex-wrap justify-center gap-x-5 gap-y-2 px-4">
        {LEGAL_LINKS.map((l) => (
          <Link key={l.href} href={l.href} className={`underline-offset-4 hover:underline ${dark ? "hover:text-slate-300" : "hover:text-slate-800"}`}>
            {l.label}
          </Link>
        ))}
        {process.env.NEXT_PUBLIC_GA_ID && (
          <ConsentSettingsLink className={`underline-offset-4 hover:underline ${dark ? "hover:text-slate-300" : "hover:text-slate-800"}`} />
        )}
      </nav>
      <p className="mt-3">© {new Date().getFullYear()} Online Sohbet Toplantı · Veriler AB&apos;de (Almanya) işlenir.</p>
    </footer>
  );
}
