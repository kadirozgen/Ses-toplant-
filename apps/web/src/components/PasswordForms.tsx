"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";

export function ForgotPasswordForm() {
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  if (sent)
    return (
      <div className="card mt-6 space-y-3" data-testid="reset-sent">
        <p className="text-lg font-semibold">E-postanızı kontrol edin</p>
        <p className="text-slate-600">Bu adrese kayıtlı bir hesap varsa şifre yenileme bağlantısı gönderdik. Gelen kutusunda yoksa &quot;Spam&quot; klasörüne bakın.</p>
        <Link href="/giris" className="btn-secondary w-full">Girişe dön</Link>
      </div>
    );

  return (
    <form
      className="card mt-6 space-y-4"
      onSubmit={async (e) => {
        e.preventDefault();
        setLoading(true);
        setError("");
        const email = String(new FormData(e.currentTarget).get("email") ?? "").trim();
        const res = await authClient.requestPasswordReset({ email, redirectTo: "/sifre-yenile" });
        setLoading(false);
        if (res.error) return setError(res.error.status === 429 ? "Çok fazla deneme yapıldı. Biraz bekleyin." : "Bir hata oluştu. Tekrar deneyin.");
        setSent(true);
      }}
    >
      <p className="text-slate-600">Hesabınızın e-posta adresini yazın. Size yeni şifre belirleme bağlantısı gönderelim.</p>
      <div>
        <label className="label" htmlFor="email">E-posta</label>
        <input className="input" id="email" name="email" type="email" required autoComplete="email" />
      </div>
      {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-red-700" role="alert">{error}</p>}
      <button className="btn-primary w-full" disabled={loading} type="submit">{loading ? "Bekleyin…" : "Bağlantı gönder"}</button>
      <p className="text-center text-slate-600"><Link href="/giris" className="font-medium text-brand-700 underline">Girişe dön</Link></p>
    </form>
  );
}

export function ResetPasswordForm() {
  const params = useSearchParams();
  const router = useRouter();
  const token = params.get("token");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  if (!token || params.get("error"))
    return (
      <div className="card mt-6 space-y-3">
        <p className="text-lg font-semibold">Bağlantının süresi dolmuş</p>
        <p className="text-slate-600">Bu bağlantı artık geçerli değil. Yeni bir bağlantı isteyin.</p>
        <Link href="/sifremi-unuttum" className="btn-primary w-full">Yeni bağlantı iste</Link>
      </div>
    );

  return (
    <form
      className="card mt-6 space-y-4"
      onSubmit={async (e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const p1 = String(f.get("password") ?? "");
        if (p1 !== String(f.get("password2") ?? "")) return setError("İki şifre aynı değil.");
        setLoading(true);
        setError("");
        const res = await authClient.resetPassword({ newPassword: p1, token });
        setLoading(false);
        if (res.error) return setError(res.error.code === "INVALID_TOKEN" ? "Bağlantının süresi dolmuş. Yeni bir bağlantı isteyin." : "Şifre en az 8 karakter olmalı.");
        router.push("/giris?sifre=yenilendi");
      }}
    >
      <div>
        <label className="label" htmlFor="password">Yeni şifre</label>
        <input className="input" id="password" name="password" type="password" required minLength={8} autoComplete="new-password" />
        <p className="mt-1 text-sm text-slate-500">En az 8 karakter.</p>
      </div>
      <div>
        <label className="label" htmlFor="password2">Yeni şifre (tekrar)</label>
        <input className="input" id="password2" name="password2" type="password" required minLength={8} autoComplete="new-password" />
      </div>
      {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-red-700" role="alert">{error}</p>}
      <button className="btn-primary w-full" disabled={loading} type="submit">{loading ? "Bekleyin…" : "Şifremi kaydet"}</button>
    </form>
  );
}

export function VerifyEmailBanner({ email }: { email: string }) {
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  return (
    <div className="border-b border-amber-200 bg-amber-50" data-testid="verify-banner">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-3 px-5 py-3 text-amber-900">
        <p className="flex-1">E-posta adresinizi doğrulayın. <span className="text-amber-700">{email} adresine bir bağlantı gönderdik.</span></p>
        <button
          className="btn-secondary py-2"
          disabled={state !== "idle"}
          onClick={async () => {
            setState("sending");
            await authClient.sendVerificationEmail({ email, callbackURL: "/panel" });
            setState("sent");
          }}
        >
          {state === "sent" ? "Tekrar gönderildi" : state === "sending" ? "Gönderiliyor…" : "Tekrar gönder"}
        </button>
      </div>
    </div>
  );
}
