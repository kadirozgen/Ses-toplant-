import { Logo } from "@/components/Logo";
import { ForgotPasswordForm } from "@/components/PasswordForms";

export default function Page() {
  return (
    <main className="mx-auto max-w-sm px-5 py-12">
      <Logo />
      <h1 className="mt-8 text-2xl font-bold">Şifremi unuttum</h1>
      <ForgotPasswordForm />
    </main>
  );
}
