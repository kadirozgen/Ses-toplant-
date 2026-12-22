"use client";
import Link from "next/link";
import Script from "next/script";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

const KEY = "toplanti:cookie-consent"; // "granted" | "denied"
export const OPEN_CONSENT_EVENT = "toplanti:open-consent";

/** Kişiye özel sayfalarda (toplantı, panel, davet) ölçüm yapılmaz */
const PRIVATE = ["/t/", "/panel", "/yonetim", "/davet", "/izle/", "/sifre-yenile"];

/**
 * Google Analytics, yalnızca kullanıcı "Kabul et" derse yüklenir (KVKK ve AB ePrivacy).
 * Ölçüm kimliği yoksa hiçbir şey göstermez.
 */
export function Analytics({ id }: { id: string }) {
  const path = usePathname() ?? "/";
  const [choice, setChoice] = useState<string | null | undefined>(undefined);

  useEffect(() => {
    setChoice(localStorage.getItem(KEY));
    const open = () => setChoice(null);
    window.addEventListener(OPEN_CONSENT_EVENT, open);
    return () => window.removeEventListener(OPEN_CONSENT_EVENT, open);
  }, []);

  if (!id || PRIVATE.some((p) => path.startsWith(p))) return null;

  const decide = (v: "granted" | "denied") => {
    localStorage.setItem(KEY, v);
    setChoice(v);
    if (v === "denied") {
      // Daha önce kabul edildiyse Analytics çerezlerini sil
      document.cookie.split(";").forEach((c) => {
        const name = c.split("=")[0].trim();
        if (name.startsWith("_ga")) document.cookie = `${name}=; Max-Age=0; path=/; domain=.${location.hostname.split(".").slice(-3).join(".")}`;
      });
    }
  };

  return (
    <>
      {choice === "granted" && (
        <>
          <Script src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`} strategy="afterInteractive" />
          <Script id="ga-init" strategy="afterInteractive">
            {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('consent','default',{ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',analytics_storage:'granted'});gtag('config',${JSON.stringify(id)},{anonymize_ip:true,allow_google_signals:false,allow_ad_personalization_signals:false});`}
          </Script>
        </>
      )}
      {choice === null && (
        <div role="dialog" aria-label="Çerez izni" className="fixed inset-x-0 bottom-0 z-50 p-3 sm:p-4" data-testid="cookie-consent">
          <div className="mx-auto flex max-w-3xl flex-col gap-3 rounded-2xl bg-white p-5 text-slate-800 shadow-2xl ring-1 ring-slate-200 sm:flex-row sm:items-center">
            <p className="flex-1 text-base">
              Siteyi geliştirmek için ziyaret sayısını Google Analytics ile ölçmek istiyoruz. İzin verir misiniz?{" "}
              <Link href="/cerez-politikasi" className="underline">Ayrıntılar</Link>
            </p>
            <div className="flex gap-2">
              <button className="btn-secondary flex-1 px-5 py-3 text-base sm:flex-none" onClick={() => decide("denied")} data-testid="consent-deny">Reddet</button>
              <button className="btn-primary flex-1 px-5 py-3 text-base sm:flex-none" onClick={() => decide("granted")} data-testid="consent-accept">Kabul et</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

/** Altbilgideki "Çerez ayarları": izin kutusunu yeniden açar */
export function ConsentSettingsLink({ className = "" }: { className?: string }) {
  return (
    <button type="button" className={className} onClick={() => window.dispatchEvent(new Event(OPEN_CONSENT_EVENT))}>
      Çerez ayarları
    </button>
  );
}
