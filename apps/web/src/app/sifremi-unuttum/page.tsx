import { Logo } from "@/components/Logo";
import { ForgotPasswordForm } from "@/components/PasswordForms";

export const metadata = { title: "Şifremi unuttum", description: "Online Sohbet Toplantı hesabınızın şifresini e-postanızla yenileyin.", alternates: { canonical: "/sifremi-unuttum" } };

export default function Page() {
  return (
    <main className="mx-auto max-w-sm px-5 py-12">
      <Logo />
      <h1 className="mt-8 text-2xl font-bold">Şifremi unuttum</h1>
      <ForgotPasswordForm />
    </main>
  );
}
