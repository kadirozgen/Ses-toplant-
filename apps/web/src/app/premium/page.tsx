import Link from "next/link";
import { PLANS } from "@kobi/shared";
import { Logo } from "@/components/Logo";

export const metadata = { title: "Premium", description: "Süre sınırı olmayan, 50 kişiye kadar toplantılar için Toplantı Premium.", alternates: { canonical: "/premium" } };

export default function PremiumPage() {
  const p = PLANS.premium;
  return (
    <main className="mx-auto max-w-lg px-5 py-12">
      <Logo />
      <div className="card mt-8">
        <h1 className="text-2xl font-bold">Premium çok yakında</h1>
        <p className="mt-2 text-slate-600">Online ödeme (iyzico) bir sonraki sürümde geliyor. Premium ile:</p>
        <ul className="mt-4 space-y-2 text-sm">
          <li>✓ Süre sınırı olmadan toplantı</li>
          <li>✓ Toplantı başına {p.maxParticipants} kişi</li>
          <li>✓ Sınırsız şirket üyesi</li>
          <li>✓ Sonra: kayıt ve Türkçe yapay zekâ özeti</li>
        </ul>
        <p className="mt-4 text-sm text-slate-600">Şimdiden geçmek isterseniz bize yazın, hesabınızı elle yükseltelim.</p>
        <Link href="/panel" className="btn-secondary mt-6">Panele dön</Link>
      </div>
    </main>
  );
}
