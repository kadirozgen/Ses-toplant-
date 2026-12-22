import Link from "next/link";
import localFont from "next/font/local";
import { LOGO_SYMBOL } from "@/lib/logo-svg";

// Logodaki yazı tipi (Nunito, OFL lisansı: src/fonts/OFL.txt)
const nunito = localFont({
  src: [
    { path: "../fonts/nunito-500.woff2", weight: "500" },
    { path: "../fonts/nunito-800.woff2", weight: "800" },
  ],
  display: "swap",
});

export function Logo({ dark = false }: { dark?: boolean }) {
  return (
    <Link href="/" className={`flex items-center gap-2 ${dark ? "text-white" : "text-[#1F2937]"}`}>
      <svg viewBox="3 18 140 96" className="h-9 w-auto shrink-0 sm:h-10" aria-hidden dangerouslySetInnerHTML={{ __html: LOGO_SYMBOL }} />
      <span className={`${nunito.className} leading-tight`}>
        <span className="block text-[15px] font-extrabold sm:text-lg">Online Sohbet Toplantı</span>
        <span className={`block text-xs font-medium ${dark ? "text-slate-300" : "text-slate-600"}`}>İşin Dijitali</span>
      </span>
    </Link>
  );
}
