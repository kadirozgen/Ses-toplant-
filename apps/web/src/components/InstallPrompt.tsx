"use client";
import { Download, Share, SquarePlus, X } from "lucide-react";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

type BIPEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };
const KEY = "toplanti:install-dismissed";

/** "Uygulamayı yükle": Android'de doğrudan kurar, iPhone'da Ana Ekrana Ekle adımlarını gösterir */
export function InstallPrompt() {
  const path = usePathname();
  const [evt, setEvt] = useState<BIPEvent | null>(null);
  const [ios, setIos] = useState(false);
  const [show, setShow] = useState(false);
  const [steps, setSteps] = useState(false);

  useEffect(() => {
    if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    const standalone = window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone;
    const dismissed = Number(localStorage.getItem(KEY) || 0) > Date.now() - 7 * 86400_000;
    if (standalone || dismissed) return;
    const ua = navigator.userAgent;
    const isIos = /iPhone|iPad|iPod/.test(ua) || (ua.includes("Macintosh") && navigator.maxTouchPoints > 1);
    if (isIos) {
      setIos(true);
      setShow(true);
    }
    const onBip = (e: Event) => {
      e.preventDefault();
      setEvt(e as BIPEvent);
      setShow(true);
    };
    const onInstalled = () => setShow(false);
    window.addEventListener("beforeinstallprompt", onBip);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onBip);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  // Toplantı ekranında gösterme
  if (!show || path.startsWith("/t/")) return null;

  const close = () => {
    localStorage.setItem(KEY, String(Date.now()));
    setShow(false);
    setSteps(false);
  };

  return (
    <>
      <div className="sticky top-0 z-50 flex items-center gap-3 bg-brand-700 px-4 py-2.5 text-white shadow-lg" data-testid="install-bar">
        <img src="/icon-192.png" alt="" className="h-9 w-9 rounded-lg" />
        <p className="min-w-0 flex-1 text-base font-medium leading-tight">Toplantı uygulamasını telefonunuza yükleyin</p>
        <button
          className="flex shrink-0 items-center gap-1.5 rounded-xl bg-white px-4 py-2 font-semibold text-brand-700"
          onClick={async () => {
            if (evt) {
              await evt.prompt();
              const c = await evt.userChoice;
              if (c.outcome === "accepted") setShow(false);
              setEvt(null);
            } else if (ios) setSteps(true);
          }}
          data-testid="install-button"
        >
          <Download size={18} /> Yükle
        </button>
        <button className="shrink-0 p-1 text-white/80 hover:text-white" onClick={close} aria-label="Kapat">
          <X size={20} />
        </button>
      </div>

      {steps && (
        <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/50 p-3" onClick={() => setSteps(false)}>
          <div className="w-full max-w-md rounded-3xl bg-white p-6 text-slate-900 shadow-2xl" onClick={(e) => e.stopPropagation()} data-testid="ios-steps">
            <h2 className="text-xl font-bold">Ana ekrana ekleyin</h2>
            <ol className="mt-4 space-y-4 text-lg">
              <li className="flex items-center gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-brand-50 font-bold text-brand-700">1</span>
                <span>
                  Aşağıdaki <Share size={20} className="inline text-blue-600" /> <b>Paylaş</b> simgesine dokunun
                </span>
              </li>
              <li className="flex items-center gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-brand-50 font-bold text-brand-700">2</span>
                <span>
                  <SquarePlus size={20} className="inline" /> <b>Ana Ekrana Ekle</b>&apos;yi seçin
                </span>
              </li>
              <li className="flex items-center gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-brand-50 font-bold text-brand-700">3</span>
                <span>Sağ üstte <b>Ekle</b>&apos;ye dokunun</span>
              </li>
            </ol>
            <button className="btn-primary mt-6 w-full py-3 text-lg" onClick={close}>Tamam</button>
          </div>
        </div>
      )}
    </>
  );
}
