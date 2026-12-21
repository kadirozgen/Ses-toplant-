import Link from "next/link";
import { CalendarClock, Hand, Link2, Mic, MonitorUp, ShieldCheck, Smartphone, UserPlus, Users, Video } from "lucide-react";
import { PLANS } from "@kobi/shared";
import { Logo } from "@/components/Logo";
import { JoinByCode } from "@/components/JoinByCode";

const steps = [
  { icon: UserPlus, title: "Kayıt olun", text: "Adınız, e-postanız ve bir şifre. Bir dakika sürer." },
  { icon: Link2, title: "Linki gönderin", text: "Size özel toplantı linkini WhatsApp ya da SMS ile paylaşın." },
  { icon: Mic, title: "Konuşun", text: "Linke tıklayan herkes toplantıya girer. Uygulama indirmek gerekmez." },
];

const features = [
  { icon: Smartphone, title: "Telefondan da olur", text: "Bilgisayar, telefon ya da tablet. Sadece tarayıcı yeterli." },
  { icon: MonitorUp, title: "Ekranınızı gösterin", text: "Bilgisayardan ekranınızı paylaşın, herkes telefondan bile görsün." },
  { icon: Hand, title: "Söz sırası", text: "Konuşmak isteyen “Söz iste” der, siz söz verirsiniz. Karışıklık olmaz." },
  { icon: ShieldCheck, title: "Kontrol sizde", text: "Misafirler kapıda bekler, siz kabul edersiniz. Sesi ve kamerayı kapatın, istemediğinizi çıkarın." },
  { icon: Video, title: "Görüntülü görüşme", text: "İsteyen kamerasını açar. Moderatör her kamerayı kapatabilir." },
  { icon: CalendarClock, title: "Planlı toplantı ve kayıt", text: "Tarih verin, davetiye gönderin. Saatinde kayıt kendiliğinden başlasın." },
];

const faq = [
  { q: "Misafirlerin hesap açması gerekiyor mu?", a: "Hayır. Gönderdiğiniz linke tıklayıp adını yazması yeterli." },
  { q: "Bir şey indirmem gerekiyor mu?", a: "Hayır. Chrome, Safari, Edge gibi bir tarayıcıda çalışır." },
  { q: "Ücretsiz sürümde ne var?", a: `Toplantı ${PLANS.free.maxMeetingMinutes} dakikaya kadar sürer ve ${PLANS.free.maxParticipants} kişi katılabilir.` },
  { q: "Linki kaybedersem ya da yanlış kişiye giderse?", a: "Panelden “Yenile”ye basın. Eski link hemen çalışmaz olur." },
];

export default function Home() {
  return (
    <main className="bg-surface-0 text-slate-100">
      <header className="relative overflow-hidden">
        <div aria-hidden className="pointer-events-none absolute -top-40 left-1/2 h-[520px] w-[900px] -translate-x-1/2 rounded-full bg-brand-500/20 blur-3xl" />
        <div className="relative mx-auto flex max-w-6xl items-center justify-between px-5 py-5">
          <Logo dark />
          <nav className="flex items-center gap-2">
            <Link href="/giris" className="btn text-slate-200 hover:bg-white/5 hover:text-white">Giriş yap</Link>
            <Link href="/kayit" className="btn-primary hidden sm:inline-flex">Ücretsiz başla</Link>
          </nav>
        </div>

        <div className="relative mx-auto grid max-w-6xl gap-10 px-5 pb-20 pt-8 md:grid-cols-[1.1fr_1fr] md:items-center md:pt-16">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full bg-white/5 px-4 py-1.5 text-sm text-brand-400 ring-1 ring-white/10">
              <span className="h-2 w-2 rounded-full bg-brand-400" /> İndirmeden de çalışır
            </p>
            <h1 className="mt-5 text-4xl font-bold leading-tight text-white md:text-6xl">
              Toplantı yapmak <span className="text-brand-400">bu kadar kolay</span>
            </h1>
            <p className="mt-5 max-w-xl text-xl leading-relaxed text-slate-300">
              Linki gönderin, herkes tek tıkla girsin. Sesli ya da görüntülü konuşun, ekranınızı ve belgelerinizi gösterin.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link href="/kayit" className="btn-primary px-8 py-4 text-lg">Ücretsiz toplantı aç</Link>
              <a href="#nasil" className="btn px-8 py-4 text-lg text-slate-200 ring-1 ring-white/15 hover:bg-white/5">Nasıl çalışır?</a>
            </div>
          </div>

          <div className="rounded-3xl bg-surface-2/80 p-6 shadow-2xl ring-1 ring-white/10 backdrop-blur sm:p-8">
            <div className="flex items-center gap-3">
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-brand-600 text-white"><Users size={24} /></span>
              <div>
                <h2 className="text-xl font-semibold text-white">Bir toplantıya katıl</h2>
                <p className="text-slate-400">Size gelen linki ya da kodu yapıştırın.</p>
              </div>
            </div>
            <JoinByCode />
          </div>
        </div>
      </header>

      <section id="nasil" className="mx-auto max-w-6xl px-5 py-20">
        <h2 className="text-center text-3xl font-bold text-white">3 adımda toplantı</h2>
        <ol className="mt-12 grid gap-6 md:grid-cols-3">
          {steps.map((s, i) => (
            <li key={s.title} className="rounded-3xl bg-surface-1 p-7 ring-1 ring-white/5">
              <div className="flex items-center gap-4">
                <span className="grid h-14 w-14 place-items-center rounded-2xl bg-brand-600/15 text-brand-400"><s.icon size={28} /></span>
                <span className="text-5xl font-bold text-white/10">{i + 1}</span>
              </div>
              <h3 className="mt-5 text-xl font-semibold text-white">{s.title}</h3>
              <p className="mt-2 text-lg text-slate-400">{s.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="border-y border-white/5 bg-surface-1 py-20">
        <div className="mx-auto max-w-6xl px-5">
          <h2 className="text-center text-3xl font-bold text-white">İhtiyacınız olan her şey</h2>
          <div className="mt-12 grid gap-6 sm:grid-cols-2">
            {features.map((f) => (
              <div key={f.title} className="flex gap-5 rounded-3xl bg-surface-2 p-7 ring-1 ring-white/5">
                <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-white/5 text-brand-400"><f.icon size={28} /></span>
                <div>
                  <h3 className="text-xl font-semibold text-white">{f.title}</h3>
                  <p className="mt-1.5 text-lg text-slate-400">{f.text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="fiyat" className="mx-auto max-w-4xl px-5 py-20">
        <h2 className="text-center text-3xl font-bold text-white">Fiyatlar</h2>
        <div className="mt-12 grid gap-6 md:grid-cols-2">
          {(["free", "premium"] as const).map((id) => {
            const p = PLANS[id];
            const premium = id === "premium";
            return (
              <div key={id} className={`rounded-3xl p-8 ring-1 ${premium ? "bg-brand-600/10 ring-brand-500/50" : "bg-surface-1 ring-white/5"}`}>
                <h3 className="text-xl font-semibold text-white">{p.name}</h3>
                <p className="mt-2 text-4xl font-bold text-white">{premium ? "Yakında" : "0 ₺"}</p>
                <ul className="mt-6 space-y-3 text-lg text-slate-300">
                  <li>✓ {p.maxMeetingMinutes ? `${p.maxMeetingMinutes} dakikaya kadar toplantı` : "Süre sınırı yok"}</li>
                  <li>✓ Toplantıda {p.maxParticipants} kişiye kadar</li>
                  <li>✓ {p.maxMembers ? `${p.maxMembers} ekip üyesi` : "Sınırsız ekip üyesi"}</li>
                  <li>✓ Kamera, ekran paylaşımı, sohbet, söz sırası</li>
                </ul>
                {!premium && <Link href="/kayit" className="btn-primary mt-8 w-full py-3.5 text-lg">Ücretsiz başla</Link>}
              </div>
            );
          })}
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-5 pb-20">
        <h2 className="text-center text-3xl font-bold text-white">Sık sorulanlar</h2>
        <div className="mt-10 space-y-3">
          {faq.map((f) => (
            <details key={f.q} className="group rounded-2xl bg-surface-1 p-6 ring-1 ring-white/5">
              <summary className="flex cursor-pointer list-none items-center justify-between text-lg font-medium text-white">
                {f.q}
                <span className="ml-4 text-2xl text-brand-400 transition group-open:rotate-45">+</span>
              </summary>
              <p className="mt-3 text-lg text-slate-400">{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      <footer className="border-t border-white/5 py-10 text-center text-slate-500">
        © {new Date().getFullYear()} Toplantı · <Link href="/gizlilik" className="underline hover:text-slate-300">Gizlilik ve KVKK</Link>
      </footer>
    </main>
  );
}
