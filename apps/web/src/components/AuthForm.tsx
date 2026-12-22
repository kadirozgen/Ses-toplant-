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

/**
 * Giriş ve kayıt tek formda. Önce giriş denenir; olmazsa ad alanı açılır.
 * Ad yazılıp tekrar gönderilirse yeni hesap oluşturulur (yanlış yazılan e-postayla kendiliğinden hesap açılmaz).
 */
export function AuthForm({ providers = [], canReset = false }: { providers?: { id: string; label: string }[]; canReset?: boolean }) {
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNext(params.get("next"));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [askName, setAskName] = useState(false);
  const [mailSent, setMailSent] = useState("");

  function message(err: { status: number; code?: string; message?: string }) {
    if (err.status === 429) return "Çok fazla deneme yapıldı. Lütfen biraz bekleyip tekrar deneyin.";
    return ERRORS[err.code ?? ""] ?? err.message ?? "Bir hata oluştu.";
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setLoading(true);
    setError("");
    const email = String(form.get("email") ?? "").trim();
    const password = String(form.get("password") ?? "");
    const name = String(form.get("name") ?? "").trim();
    let err = (await authClient.signIn.email({ email, password, callbackURL: next })).error;
    if (err?.code === "INVALID_EMAIL_OR_PASSWORD") {
      if (!name) {
        setAskName(true);
        setLoading(false);
        return;
      }
      const created = await authClient.signUp.email({ email, password, name, callbackURL: next });
      err = created.error;
      // Oturum açılmadıysa önce e-postanın doğrulanması gerekiyor
      if (!err && !created.data?.token) {
        setMailSent(email);
        return;
      }
      if (err?.code?.startsWith("USER_ALREADY_EXISTS")) {
        setError("Bu e-posta ile bir hesap var ama şifre yanlış.");
        setLoading(false);
        return;
      }
    }
    if (err?.code === "EMAIL_NOT_VERIFIED") {
      setMailSent(email);
      return;
    }
    if (err) {
      setError(message(err));
      setLoading(false);
      return;
    }
    router.push(next);
    router.refresh();
  }

  if (mailSent) {
    return (
      <div className="card mt-6 space-y-3" data-testid="check-mail" role="status">
        <p className="text-lg font-semibold">E-postanıza bakın</p>
        <p className="text-slate-700">
          <b>{mailSent}</b> adresine bir e-posta gönderdik. İçindeki düğmeye basın, hesabınız açılsın.
        </p>
        <p className="text-sm text-slate-500">Gelmediyse “Spam” klasörüne bakın.</p>
        <button type="button" className="btn-secondary w-full" onClick={() => { setMailSent(""); setLoading(false); }}>
          Geri dön
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="card mt-6 space-y-4">
      {params.get("hata") === "sosyal" && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
          {params.get("error") === "account_not_linked"
            ? "Bu adresle şifreli bir hesap var ama e-posta henüz doğrulanmamış. Aşağıdan e-posta ve şifrenizle “Devam et”e basın, size doğrulama e-postası gönderelim."
            : "Giriş tamamlanamadı. Lütfen tekrar deneyin."}
        </p>
      )}
      {params.get("sifre") === "yenilendi" && (
        <p className="rounded-lg bg-brand-50 px-3 py-2 text-brand-700" data-testid="password-changed">Şifreniz değişti. Yeni şifrenizle giriş yapın.</p>
      )}
      {params.get("dogrulandi") !== null && (
        <p className="rounded-lg bg-brand-50 px-3 py-2 text-brand-700">E-posta adresiniz doğrulandı.</p>
      )}
      <SocialButtons providers={providers} next={next} />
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
          autoComplete="current-password"
        />
        {canReset && (
          <Link href="/sifremi-unuttum" className="mt-2 inline-block text-brand-700 underline">Şifremi unuttum</Link>
        )}
      </div>
      {askName && (
        <div className="space-y-3 rounded-lg bg-brand-50 px-3 py-3" data-testid="new-account">
          <p className="text-brand-700" role="alert">
            <b>İlk kez mi geliyorsunuz?</b> Adınızı yazıp tekrar “Devam et”e basın. Hesabınız varsa şifrenizi kontrol edin.
          </p>
          <div>
            <label className="label" htmlFor="name">Ad soyad</label>
            <input className="input" id="name" name="name" maxLength={50} autoComplete="name" autoFocus />
          </div>
        </div>
      )}
      {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{error}</p>}
      <button className="btn-primary w-full" disabled={loading} type="submit">
        {loading ? "Bekleyin…" : "Devam et"}
      </button>
      <p className="text-xs text-slate-500">
        Devam ederek <Link href="/kullanim-kosullari" className="underline">kullanım koşullarını</Link> kabul etmiş ve <Link href="/gizlilik" className="underline">aydınlatma metnini</Link> okumuş olursunuz.
      </p>
    </form>
  );
}
