import { Suspense } from "react";
import { Logo } from "@/components/Logo";
import { ResetPasswordForm } from "@/components/PasswordForms";

export default function Page() {
  return (
    <main className="mx-auto max-w-sm px-5 py-12">
      <Logo />
      <h1 className="mt-8 text-2xl font-bold">Yeni şifre belirleyin</h1>
      <Suspense>
        <ResetPasswordForm />
      </Suspense>
    </main>
  );
}
