"use client";
import { Link2, RefreshCw } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { WhatsAppButton } from "@/components/WhatsAppButton";
import { useModerationContext } from "./ModerationContext";

type Links = { guest: string; host: string | null };

/** Moderatör için: misafir ve moderatör linklerini kopyalama ve yenileme. */
export function InviteLink() {
  const { code, setCode: onCodeChange, token } = useModerationContext();
  const auth = { authorization: `Bearer ${token}` };
  const [open, setOpen] = useState(false);
  const [links, setLinks] = useState<Links | null>(null);
  const [error, setError] = useState("");
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    fetch(`/api/rooms/${code}/links`, { headers: auth })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: Links | null) => (d ? setLinks(d) : setError("Linkler alınamadı.")))
      .catch(() => setError("Linkler alınamadı."));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, code]);

  // Dışarı tıklayınca ya da Esc ile kapanır
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  async function reset(which: "guest" | "host") {
    const label = which === "guest" ? "Misafir" : "Moderatör";
    if (!window.confirm(`${label} linki yenilensin mi? Eski link çalışmaz; toplantıdakiler etkilenmez.`)) return;
    setError("");
    const res = await fetch(`/api/rooms/${code}/reset-link`, {
      method: "POST",
      headers: { "content-type": "application/json", ...auth },
      body: JSON.stringify({ which }),
    }).catch(() => null);
    const data = res?.ok ? ((await res.json()) as { code: string }) : null;
    if (!data?.code || !links) return setError("Link yenilenemedi.");
    const old = links[which];
    setLinks({ ...links, [which]: data.code });
    // Kendi girdiğimiz link yenilendiyse adres çubuğunu ve moderasyon kodunu güncelle
    if (old === code) {
      window.history.replaceState(null, "", `/t/${data.code}`);
      onCodeChange(data.code);
    }
  }

  const origin = typeof window === "undefined" ? "" : window.location.origin;

  return (
    <div className="relative" ref={box}>
      <button
        className="flex items-center gap-1.5 rounded-full bg-surface-3 px-3 py-1.5 text-xs font-medium text-slate-200 ring-1 ring-white/5 hover:bg-white/10"
        onClick={() => setOpen((o) => !o)}
        data-testid="invite-toggle"
      >
        <Link2 size={14} /> Davet linki
      </button>
      {open && (
        <div className="absolute right-0 z-40 mt-2 w-80 space-y-4 rounded-xl border border-line bg-surface-2 p-4 shadow-xl">
          {!links && !error && <p className="text-sm text-slate-400">Yükleniyor…</p>}
          {links && (
            <>
              <LinkBlock
                title="Misafir linki"
                hint="Hesap açmadan katılır."
                url={`${origin}/t/${links.guest}`}
                testId="meeting-invite-url"
                onReset={() => reset("guest")}
              />
              {links.host && (
                <LinkBlock
                  title="Moderatör linki"
                  hint="Bu linkle gelen moderatör olur. Yalnızca güvendiklerinize verin."
                  url={`${origin}/t/${links.host}`}
                  testId="meeting-host-url"
                  onReset={() => reset("host")}
                />
              )}
              <p className="text-xs text-slate-400">Linkler siz yenileyene kadar geçerlidir.</p>
            </>
          )}
          {error && <p className="text-xs text-red-300">{error}</p>}
        </div>
      )}
    </div>
  );
}

function LinkBlock({ title, hint, url, testId, onReset }: { title: string; hint: string; url: string; testId: string; onReset: () => void }) {
  const [copied, setCopied] = useState(false);
  return (
    <div>
      <p className="text-sm font-medium">{title}</p>
      <p className="text-xs text-slate-400">{hint}</p>
      <p className="mt-2 break-all rounded-lg bg-surface-1 px-3 py-2 font-mono text-xs" data-testid={testId}>{url}</p>
      <div className="mt-2 flex gap-2">
        <button
          className="btn-primary flex-1 py-1.5"
          onClick={async () => {
            await navigator.clipboard.writeText(url).catch(() => undefined);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
          }}
        >
          {copied ? "Kopyalandı" : "Kopyala"}
        </button>
        <button className="btn flex-1 border border-line py-1.5 text-slate-200 hover:bg-white/5" onClick={onReset} data-testid={`${testId}-reset`}>
          <RefreshCw size={14} /> Yenile
        </button>
      </div>
      <WhatsAppButton url={url} className="mt-2 w-full py-1.5 text-sm" testId={`${testId}-whatsapp`} />
    </div>
  );
}
