"use client";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";

const COLORS: Record<string, string> = {
  google: "#ea4335",
  microsoft: "#00a4ef",
  apple: "#000000",
  facebook: "#1877f2",
  linkedin: "#0a66c2",
  github: "#24292f",
};

export function SocialButtons({ providers, next, mode }: { providers: { id: string; label: string }[]; next: string; mode: "login" | "register" }) {
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");
  if (!providers.length) return null;
  return (
    <div className="space-y-2">
      {providers.map((p) => (
        <button
          key={p.id}
          type="button"
          className="btn-secondary w-full"
          disabled={!!busy}
          data-testid={`social-${p.id}`}
          onClick={async () => {
            setBusy(p.id);
            setError("");
            const res = await authClient.signIn.social({ provider: p.id, callbackURL: next, errorCallbackURL: "/giris?hata=sosyal" });
            if (res?.error) {
              setError(`${p.label} ile ${mode === "register" ? "kayıt" : "giriş"} başlatılamadı.`);
              setBusy(null);
            }
          }}
        >
          <span className="grid h-5 w-5 place-items-center rounded text-[11px] font-bold text-white" style={{ background: COLORS[p.id] ?? "#475569" }} aria-hidden>
            {p.label[0]}
          </span>
          {busy === p.id ? "Yönlendiriliyor…" : `${p.label} ile ${mode === "register" ? "kaydol" : "giriş yap"}`}
        </button>
      ))}
      {error && <p className="text-sm text-red-700" role="alert">{error}</p>}
      <div className="flex items-center gap-3 py-1 text-xs text-slate-400">
        <span className="h-px flex-1 bg-slate-200" /> ya da e-posta ile <span className="h-px flex-1 bg-slate-200" />
      </div>
    </div>
  );
}
