"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";

const ERRORS: Record<string, string> = {
  INVALID_EMAIL_OR_PASSWORD: "E-posta ya da şifre hatalı.",
  USER_ALREADY_EXISTS: "Bu e-posta ile zaten bir hesap var.",
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: "Bu e-posta ile zaten bir hesap var.",
  PASSWORD_TOO_SHORT: "Şifre en az 8 karakter olmalı.",
  INVALID_EMAIL: "Geçerli bir e-posta girin.",
};

function safeNext(next: string | null) {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : "/panel";
}

export function AuthForm({ mode, social = [] }: { mode: "login" | "register"; social?: { id: string; label: string }[] }) {
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNext(params.get("next"));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(params.get("error") ? "Hesapla giriş tamamlanamadı. Lütfen tekrar deneyin." : "");

  async function socialSignIn(provider: string) {
    setLoading(true);
    setError("");
    const back = mode === "login" ? "/giris" : "/kayit";
    const res = await authClient.signIn.social({ provider, callbackURL: next, errorCallbackURL: `${back}?error=1` });
    if (res?.error) {
      setLoading(false);
      setError(res.error.message ?? "Bir hata oluştu.");
    }
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setLoading(true);
    setError("");
    const email = String(form.get("email") ?? "").trim();
    const password = String(form.get("password") ?? "");
    const res =
      mode === "register"
        ? await authClient.signUp.email({ email, password, name: String(form.get("name") ?? "").trim() })
        : await authClient.signIn.email({ email, password });
    setLoading(false);
    if (res.error) {
      setError(
        res.error.status === 429
          ? "Çok fazla deneme yapıldı. Lütfen biraz bekleyip tekrar deneyin."
          : (ERRORS[res.error.code ?? ""] ?? res.error.message ?? "Bir hata oluştu."),
      );
      return;
    }
    router.push(next);
    router.refresh();
  }

  const other = mode === "login" ? { href: "/kayit", q: "Hesabın yok mu?", a: "Kayıt ol" } : { href: "/giris", q: "Hesabın var mı?", a: "Giriş yap" };

  return (
    <form onSubmit={onSubmit} className="card mt-6 space-y-4">
      {social.length > 0 && (
        <>
          <div className="space-y-2" data-testid="social-buttons">
            {social.map((p) => (
              <button key={p.id} type="button" className="btn-secondary w-full" disabled={loading} onClick={() => socialSignIn(p.id)}>
                {p.label} ile {mode === "login" ? "giriş yap" : "devam et"}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-3 text-xs text-slate-400">
            <span className="h-px flex-1 bg-slate-200" />
            ya da e-posta ile
            <span className="h-px flex-1 bg-slate-200" />
          </div>
        </>
      )}
      {mode === "register" && (
        <div>
          <label className="label" htmlFor="name">Ad soyad</label>
          <input className="input" id="name" name="name" required maxLength={50} autoComplete="name" />
        </div>
      )}
      <div>
        <label className="label" htmlFor="email">E-posta</label>
        <input className="input" id="email" name="email" type="email" required autoComplete="email" />
      </div>
      <div>
        <label className="label" htmlFor="password">Şifre</label>
        <input
          className="input"
          id="password"
          name="password"
          type="password"
          required
          minLength={8}
          autoComplete={mode === "login" ? "current-password" : "new-password"}
        />
      </div>
      {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{error}</p>}
      <button className="btn-primary w-full" disabled={loading} type="submit">
        {loading ? "Bekleyin…" : mode === "login" ? "Giriş yap" : "Hesap oluştur"}
      </button>
      {mode === "register" && (
        <p className="text-xs text-slate-500">
          Hesap oluşturarak <Link href="/gizlilik" className="underline">aydınlatma metnini</Link> okuduğunuzu kabul edersiniz.
        </p>
      )}
      <p className="text-center text-sm text-slate-600">
        {other.q}{" "}
        <Link href={`${other.href}${params.get("next") ? `?next=${encodeURIComponent(next)}` : ""}`} className="font-medium text-brand-700 underline">
          {other.a}
        </Link>
      </p>
    </form>
  );
}
