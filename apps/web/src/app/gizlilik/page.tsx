import { Logo } from "@/components/Logo";

export default function PrivacyPage() {
  return (
    <main className="mx-auto max-w-2xl px-5 py-12">
      <Logo />
      <article className="card mt-8 space-y-3 text-sm leading-relaxed text-slate-700">
        <h1 className="text-2xl font-bold text-slate-900">Gizlilik ve KVKK aydınlatma metni (taslak)</h1>
        <p className="rounded bg-amber-50 p-2 text-amber-800">Bu metin bir taslaktır; yayından önce bir avukat tarafından gözden geçirilmelidir.</p>
        <p><b>Hangi verileri işliyoruz?</b> Hesap için ad, e-posta ve şifrenizin özetini (şifrenin kendisini değil); toplantıya misafir olarak katılırken girdiğiniz adı.</p>
        <p><b>Ses ve ekran:</b> Toplantıdaki ses ve ekran paylaşımı yalnızca canlı olarak katılımcılara iletilir. Bu sürümde kayıt yapılmaz, saklanmaz.</p>
        <p><b>Sohbet mesajları:</b> Yalnızca toplantı süresince katılımcılar arasında iletilir, sunucuda saklanmaz.</p>
        <p><b>Verinin yeri:</b> Sunucular Türkiye'de çalışacak şekilde tasarlanmıştır; verileriniz yurt dışına aktarılmaz.</p>
        <p><b>Haklarınız:</b> KVKK 11. madde kapsamındaki haklarınız için bize e-posta ile başvurabilirsiniz.</p>
      </article>
    </main>
  );
}
