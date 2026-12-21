import Link from "next/link";
import { PLANS } from "@kobi/shared";
import { Logo } from "@/components/Logo";
import { JoinByCode } from "@/components/JoinByCode";

const features = [
  { title: "Linkle katılım", text: "Misafirler hesap açmadan, tarayıcıdan ya da telefondan tek tıkla katılır." },
  { title: "Net ses", text: "Gürültü bastırma ve yankı engelleme açık; zayıf bağlantıda bile ses önce gelir." },
  { title: "Ekran paylaşımı", text: "Bilgisayardan ekranınızı paylaşın, katılımcılar telefondan bile izlesin." },
  { title: "Toplantı araçları", text: "Sohbet, el kaldırma, sessize alma ve katılımcı çıkarma." },
  { title: "Veriniz Türkiye'de", text: "Sunucular yurt içinde çalışacak şekilde tasarlandı; KVKK için yurt dışı aktarım yok." },
  { title: "Şirket alanı", text: "Ekibinizi davet edin, kalıcı toplantı odaları oluşturun." },
];

export default function Home() {
  return (
    <main>
      <header className="bg-ink-900">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4">
          <Logo dark />
          <nav className="flex items-center gap-2">
            <Link href="/giris" className="btn text-slate-200 hover:text-white">Giriş</Link>
            <Link href="/kayit" className="btn-primary">Ücretsiz başla</Link>
          </nav>
        </div>
        <div className="mx-auto grid max-w-6xl gap-10 px-5 pb-20 pt-12 md:grid-cols-2 md:items-center">
          <div>
            <h1 className="text-4xl font-bold leading-tight text-white md:text-5xl">KOBİ'ler için sade, yerli sesli toplantı</h1>
            <p className="mt-4 text-lg text-slate-300">
              Kurulum yok, karmaşa yok. Linki paylaşın, ekibiniz ve müşterileriniz sesle katılsın, ekranınızı görsün.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/kayit" className="btn-primary px-6 py-3 text-base">Şirketini oluştur</Link>
              <a href="#fiyat" className="btn border border-slate-600 px-6 py-3 text-base text-slate-200 hover:bg-ink-700">Fiyatlar</a>
            </div>
          </div>
          <div className="rounded-2xl bg-ink-800 p-6 ring-1 ring-ink-700">
            <h2 className="text-lg font-semibold text-white">Bir toplantıya katıl</h2>
            <p className="mt-1 text-sm text-slate-400">Size gönderilen linki ya da kodu yapıştırın.</p>
            <JoinByCode />
          </div>
        </div>
      </header>

      <section className="mx-auto max-w-6xl px-5 py-16">
        <h2 className="text-2xl font-bold">İhtiyacınız olan her şey, fazlası değil</h2>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f) => (
            <div key={f.title} className="card">
              <h3 className="font-semibold">{f.title}</h3>
              <p className="mt-1 text-sm text-slate-600">{f.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="fiyat" className="bg-white py-16">
        <div className="mx-auto max-w-4xl px-5">
          <h2 className="text-center text-2xl font-bold">Fiyatlar</h2>
          <div className="mt-8 grid gap-5 md:grid-cols-2">
            {(["free", "premium"] as const).map((id) => {
              const p = PLANS[id];
              return (
                <div key={id} className={`card ${id === "premium" ? "border-brand-500 ring-2 ring-brand-100" : ""}`}>
                  <h3 className="text-lg font-semibold">{p.name}</h3>
                  <p className="mt-1 text-3xl font-bold">{id === "free" ? "0 ₺" : "Yakında"}</p>
                  <ul className="mt-4 space-y-2 text-sm text-slate-700">
                    <li>✓ {p.maxMeetingMinutes ? `${p.maxMeetingMinutes} dakikaya kadar toplantı` : "Süre sınırı yok"}</li>
                    <li>✓ Toplantı başına {p.maxParticipants} kişi</li>
                    <li>✓ {p.maxMembers ? `${p.maxMembers} şirket üyesi` : "Sınırsız şirket üyesi"}</li>
                    <li>✓ Ekran paylaşımı, sohbet, el kaldırma</li>
                    {id === "premium" && <li>✓ Sonra: kayıt ve Türkçe yapay zekâ özeti</li>}
                  </ul>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <footer className="border-t border-slate-200 py-8 text-center text-sm text-slate-500">
        © {new Date().getFullYear()} Toplantı · <Link href="/gizlilik" className="underline">Gizlilik ve KVKK</Link>
      </footer>
    </main>
  );
}
