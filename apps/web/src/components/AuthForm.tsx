"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import { SocialButtons } from "./SocialButtons";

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

export function AuthForm({ mode, providers = [], canReset = false }: { mode: "login" | "register"; providers?: { id: string; label: string }[]; canReset?: boolean }) {
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNext(params.get("next"));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setLoading(true);
    setError("");
    const email = String(form.get("email") ?? "").trim();
    const password = String(form.get("password") ?? "");
    const res =
      mode === "register"
        ? await authClient.signUp.email({ email, password, name: String(form.get("name") ?? "").trim(), callbackURL: "/panel" })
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
      {params.get("hata") === "sosyal" && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">Giriş tamamlanamadı. Lütfen tekrar deneyin.</p>
      )}
      {params.get("sifre") === "yenilendi" && (
        <p className="rounded-lg bg-brand-50 px-3 py-2 text-brand-700" data-testid="password-changed">Şifreniz değişti. Yeni şifrenizle giriş yapın.</p>
      )}
      {params.get("dogrulandi") !== null && (
        <p className="rounded-lg bg-brand-50 px-3 py-2 text-brand-700">E-posta adresiniz doğrulandı.</p>
      )}
      <SocialButtons providers={providers} next={next} mode={mode} />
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
        {mode === "login" && canReset && (
          <Link href="/sifremi-unuttum" className="mt-2 inline-block text-brand-700 underline">Şifremi unuttum</Link>
        )}
      </div>
      {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{error}</p>}
      <button className="btn-primary w-full" disabled={loading} type="submit">
        {loading ? "Bekleyin…" : mode === "login" ? "Giriş yap" : "Hesap oluştur"}
      </button>
      {mode === "register" && (
        <p className="text-xs text-slate-500">
          Hesap oluşturarak <Link href="/kullanim-kosullari" className="underline">kullanım koşullarını</Link> kabul etmiş ve <Link href="/gizlilik" className="underline">aydınlatma metnini</Link> okumuş olursunuz.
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
