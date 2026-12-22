import Link from "next/link";
import { SiteFooter } from "@/components/SiteFooter";
import { CalendarClock, Download, Globe2, Hand, Link2, MessageCircle, Mic, MonitorUp, PhoneOff, ShieldCheck, Smartphone, UserPlus, Users, Video } from "lucide-react";
import { JsonLd } from "@/components/JsonLd";
import { homeLd } from "@/lib/structured-data";
import { PLANS } from "@kobi/shared";
import { Logo } from "@/components/Logo";
import { JoinByCode } from "@/components/JoinByCode";

const steps = [
  { icon: UserPlus, title: "Giriş yapın", text: "Google hesabınızla ya da e-postanızla. Bir dakika sürer." },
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
  { q: "Telefonda çalışır mı?", a: "Evet. Android ve iPhone'da tarayıcıdan açılır. İsterseniz “Uygulamayı yükle” ile ana ekranınıza ekleyebilirsiniz." },
  { q: "Toplantıyı kaydedebilir miyim?", a: "Evet. Kaydı yalnızca moderatör başlatır ve kayıt sürerken herkes ekranda “KAYIT” yazısını görür. Bir kayıt en çok 2 saat sürer ve 24 saat saklanır." },
  { q: "Verilerim nerede tutuluyor?", a: "Avrupa Birliği'nde, Almanya'daki sunucularda. Sesli ve görüntülü konuşmalar saklanmaz. Ayrıntılar Gizlilik ve KVKK sayfasında." },
  { q: "Zoom ya da Meet'ten farkı ne?", a: "Tamamen Türkçe ve çok sade: büyük, yazılı düğmeler, az seçenek. Misafirler hesap açmadan girer, linki WhatsApp'tan tek dokunuşla gönderirsiniz." },
];

const trust = [
  { icon: Download, text: "İndirme gerekmez" },
  { icon: MessageCircle, text: "WhatsApp ile davet" },
  { icon: ShieldCheck, text: "Bekleme salonu ve moderatör onayı" },
  { icon: Globe2, text: "Veriler AB'de, KVKK'ya uygun" },
];

export default function Home() {
  return (
    <main className="bg-surface-0 text-slate-100">
      <JsonLd data={homeLd(faq)} />
      <header className="relative overflow-hidden">
        <div aria-hidden className="pointer-events-none absolute -top-40 left-1/2 h-[520px] w-[900px] -translate-x-1/2 rounded-full bg-brand-500/20 blur-3xl" />
        <div className="relative mx-auto flex max-w-6xl items-center justify-between px-5 py-5">
          <Logo dark />
          <nav className="flex items-center gap-2">
            <Link href="/giris" className="btn-primary shrink-0 whitespace-nowrap px-4">Giriş yap</Link>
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
              <Link href="/giris" className="btn-primary px-8 py-4 text-lg">Ücretsiz toplantı aç</Link>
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
        <ul className="relative mx-auto grid max-w-6xl grid-cols-2 gap-3 px-5 pb-14 md:grid-cols-4" aria-label="Öne çıkanlar">
          {trust.map((t) => (
            <li key={t.text} className="flex items-center gap-3 rounded-2xl bg-white/[0.03] px-4 py-3 text-base text-slate-300 ring-1 ring-white/5">
              <t.icon size={20} className="shrink-0 text-brand-400" aria-hidden /> {t.text}
            </li>
          ))}
        </ul>
      </header>

      <section aria-label="Toplantı ekranı" className="mx-auto max-w-5xl px-5 pt-6">
        <MeetingPreview />
      </section>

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

      <section id="fiyat" className="mx-auto max-w-6xl px-5 py-20">
        <h2 className="text-center text-3xl font-bold text-white">Fiyatlar</h2>
        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {(["free", "premium", "voice"] as const).map((id) => {
            const p = PLANS[id];
            const premium = id === "premium";
            const voice = id === "voice";
            return (
              <div key={id} className={`rounded-3xl p-8 ring-1 ${premium ? "bg-brand-600/10 ring-brand-500/50" : "bg-surface-1 ring-white/5"}`}>
                <h3 className="text-xl font-semibold text-white">{p.name}</h3>
                <p className="mt-2 text-4xl font-bold text-white">{p.monthlyPriceTry} ₺{(premium || voice) && <span className="text-lg font-normal text-slate-400"> / ay, KDV dahil</span>}</p>
                {(premium || voice) && <p className="mt-1 text-base font-semibold text-brand-400">Çok yakında</p>}
                <ul className="mt-6 space-y-3 text-lg text-slate-300">
                  <li>✓ {voice ? "5 saate kadar toplantı" : p.maxMeetingMinutes ? `${p.maxMeetingMinutes} dakikaya kadar toplantı` : "Süre sınırı yok"}</li>
                  <li>✓ Toplantıda {p.maxParticipants} kişiye kadar</li>
                  <li>✓ {p.maxMembers ? `${p.maxMembers} ekip üyesi` : "Sınırsız ekip üyesi"}</li>
                  <li>✓ {voice ? "Yalnız ses: moderatörler konuşur, diğerleri dinler" : "Kamera, ekran paylaşımı, sohbet, söz sırası"}</li>
                </ul>
                {!premium && !voice && <Link href="/giris" className="btn-primary mt-8 w-full py-3.5 text-lg">Ücretsiz başla</Link>}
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

      <section className="mx-auto max-w-6xl px-5 pb-24">
        <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-brand-600 to-brand-700 px-8 py-14 text-center shadow-2xl md:px-16">
          <div aria-hidden className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-white/10 blur-2xl" />
          <h2 className="relative text-3xl font-bold text-white md:text-4xl">İlk toplantınızı şimdi açın</h2>
          <p className="relative mx-auto mt-3 max-w-xl text-lg text-white/85">Ücretsiz. Kredi kartı istemez. Bir dakikada hazır.</p>
          <Link href="/giris" className="relative mt-8 inline-flex rounded-2xl bg-white px-8 py-4 text-lg font-semibold text-brand-700 shadow-lg hover:bg-brand-50">
            Ücretsiz toplantı aç
          </Link>
        </div>
      </section>

      <SiteFooter dark />
    </main>
  );
}

/** Toplantı ekranının sade bir önizlemesi (gerçek ekran düzeniyle aynı) */
function MeetingPreview() {
  const people = [
    { initials: "AY", name: "Ayşe", color: "bg-pink-700", talking: true },
    { initials: "MK", name: "Mehmet", color: "bg-sky-700" },
    { initials: "ZD", name: "Zeynep", color: "bg-amber-700" },
  ];
  const controls = [
    { icon: Mic, label: "Sesimi kapat" },
    { icon: Video, label: "Kamerayı aç" },
    { icon: MonitorUp, label: "Ekran paylaş" },
    { icon: Hand, label: "Söz iste" },
  ];
  return (
    <div className="rounded-[2rem] bg-surface-1 p-4 shadow-2xl ring-1 ring-white/10 sm:p-6" aria-hidden>
      <div className="flex items-center justify-between px-1 pb-4">
        <div>
          <p className="font-semibold text-white">Satış ekibi · Haftalık toplantı</p>
          <p className="text-sm text-brand-400">● 3 kişi</p>
        </div>
        <span className="rounded-full bg-brand-600 px-4 py-1.5 text-sm font-semibold text-white">Yönetim</span>
      </div>
      <div className="grid grid-cols-3 gap-3">
        {people.map((p) => (
          <div key={p.name} className={`flex aspect-[4/3] flex-col items-center justify-center rounded-2xl bg-surface-2 ring-1 ${p.talking ? "ring-2 ring-brand-400" : "ring-white/5"}`}>
            <span className={`grid h-12 w-12 place-items-center rounded-full text-lg font-semibold text-white sm:h-16 sm:w-16 sm:text-xl ${p.color}`}>{p.initials}</span>
            <span className="mt-2 truncate px-2 text-xs text-slate-300 sm:text-sm">{p.name}</span>
          </div>
        ))}
      </div>
      <div className="mt-4 flex justify-center gap-2">
        {controls.map((c, i) => (
          <span key={c.label} className={`${i >= 2 ? "hidden sm:flex" : "flex"} min-w-[4.2rem] flex-col items-center gap-1 rounded-xl bg-surface-2 px-2 py-2 text-[11px] text-slate-200 sm:min-w-[5.5rem] sm:text-xs`}>
            <c.icon size={18} /> {c.label}
          </span>
        ))}
        <span className="flex min-w-[4.2rem] flex-col items-center gap-1 rounded-xl bg-red-600 px-2 py-2 text-[11px] font-semibold text-white sm:min-w-[5.5rem] sm:text-xs">
          <PhoneOff size={18} /> Çık
        </span>
      </div>
    </div>
  );
}
