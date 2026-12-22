import { Suspense } from "react";
import { Logo } from "@/components/Logo";
import { AuthForm } from "@/components/AuthForm";
import { enabledSocialProviders } from "@/lib/social";
import { mailUiEnabled } from "@/lib/mail";

export const metadata = { title: "Giriş yap", description: "Online Sohbet Toplantı hesabınıza girin: odalarınız, planlı toplantılarınız ve kayıtlarınız.", alternates: { canonical: "/giris" } };

export const dynamic = "force-dynamic";

export default function Page() {
  return (
    <main className="mx-auto max-w-sm px-5 py-12">
      <Logo />
      <h1 className="mt-8 text-2xl font-bold">Giriş yap</h1>
      <Suspense>
        <AuthForm mode="login" providers={enabledSocialProviders()} canReset={mailUiEnabled()} />
      </Suspense>
    </main>
  );
}
