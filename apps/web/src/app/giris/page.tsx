import { Suspense } from "react";
import { Logo } from "@/components/Logo";
import { AuthForm } from "@/components/AuthForm";
import { enabledSocialProviders } from "@/lib/social";
import { mailUiEnabled } from "@/lib/mail";

export const metadata = { title: "Giriş yap", description: "Google ya da e-posta ile girin, hesabınız yoksa bir dakikada ücretsiz açılır. Toplantı linkinizi hemen alın.", alternates: { canonical: "/giris" } };

export const dynamic = "force-dynamic";

export default function Page() {
  return (
    <main className="mx-auto max-w-sm px-5 py-12">
      <Logo />
      <h1 className="mt-8 text-2xl font-bold">Giriş yap</h1>
      <p className="mt-1 text-slate-600">Hesabınız yoksa buradan ücretsiz açılır.</p>
      <Suspense>
        <AuthForm providers={enabledSocialProviders()} canReset={mailUiEnabled()} />
      </Suspense>
    </main>
  );
}
