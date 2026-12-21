import { Suspense } from "react";
import { Logo } from "@/components/Logo";
import { AuthForm } from "@/components/AuthForm";
import { enabledSocialProviders } from "@/lib/social";

export const metadata = { title: "Ücretsiz kayıt", description: "Bir dakikada ücretsiz hesap açın, toplantı linkinizi hemen alın. Misafirleriniz uygulama indirmeden katılır.", alternates: { canonical: "/kayit" } };

export const dynamic = "force-dynamic";

export default function Page() {
  return (
    <main className="mx-auto max-w-sm px-5 py-12">
      <Logo />
      <h1 className="mt-8 text-2xl font-bold">Ücretsiz hesap oluştur</h1>
      <Suspense>
        <AuthForm mode="register" providers={enabledSocialProviders()} />
      </Suspense>
    </main>
  );
}
