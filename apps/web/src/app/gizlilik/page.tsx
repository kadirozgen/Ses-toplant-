import Link from "next/link";
import { Logo } from "@/components/Logo";

export const metadata = { title: "Gizlilik ve KVKK aydınlatma metni · Toplantı" };

const UPDATED = "21 Aralık 2026";

export default function PrivacyPage() {
  return (
    <main className="mx-auto max-w-3xl px-5 py-12">
      <Link href="/"><Logo /></Link>
      <article className="card mt-8 space-y-6 leading-relaxed text-slate-700">
        <header className="space-y-2">
          <h1 className="text-2xl font-bold text-slate-900">Kişisel Verilerin Korunması Aydınlatma Metni</h1>
          <p className="text-sm text-slate-500">Son güncelleme: {UPDATED}</p>
          <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
            Bu metin taslaktır. Yayından önce bir avukat tarafından gözden geçirilmelidir.
          </p>
        </header>

        <p>
          Bu metin, 6698 sayılı Kişisel Verilerin Korunması Kanunu (&quot;KVKK&quot;) 10. maddesi uyarınca, Toplantı hizmetini
          (toplanti.akillibilisim.com.tr) kullanırken kişisel verilerinizin nasıl işlendiğini anlatır.
        </p>

        <Section title="1. Veri sorumlusu">
          <p>Veri sorumlusu, akillibilisim.com.tr alan adı altında Toplantı hizmetini sunan işletmedir. (Unvan, adres ve iletişim bilgileri eklenecektir.)</p>
        </Section>

        <Section title="2. Hangi verileri işliyoruz?">
          <ul className="list-disc space-y-1.5 pl-5">
            <li><b>Hesap bilgileri:</b> ad soyad, e-posta adresi, şifrenizin geri çevrilemez özeti (şifrenin kendisi saklanmaz). Google gibi bir hesapla girerseniz o hesabın adı, e-postası ve profil fotoğrafı.</li>
            <li><b>Misafir bilgileri:</b> hesap açmadan toplantıya katılırken yazdığınız ad.</li>
            <li><b>Toplantı verileri:</b> ses, ekran paylaşımı ve sohbet mesajları. Bunlar canlı olarak katılımcılara iletilir; kayıt yapılmadıkça saklanmaz.</li>
            <li><b>Toplantı kayıtları:</b> moderatör kaydı başlatırsa toplantının sesi ve paylaşılan ekran görüntüsü video dosyası olarak saklanır.</li>
            <li><b>Planlı toplantı bilgileri:</b> toplantı adı, tarih ve saat.</li>
            <li><b>Teknik veriler:</b> IP adresi, tarayıcı bilgisi, oturum bilgisi ve güvenlik kayıtları.</li>
          </ul>
        </Section>

        <Section title="3. Toplantı kaydı hakkında">
          <p>
            Kaydı yalnızca toplantının moderatörü başlatabilir. Kayıt başladığında tüm katılımcılara bildirim gösterilir ve
            kayıt süresince ekranın üstünde kırmızı &quot;KAYIT&quot; işareti görünür. Kaydedilmek istemeyen katılımcı
            toplantıdan ayrılabilir. Kayıtlara yalnızca ilgili çalışma alanının üyeleri erişebilir; üyeler kayıtları istedikleri
            zaman silebilir. Kayıt yapan çalışma alanı, katılımcılarını bilgilendirmekten kendisi de sorumludur.
          </p>
        </Section>

        <Section title="4. Verileri hangi amaçla ve hangi hukuki sebeple işliyoruz?">
          <ul className="list-disc space-y-1.5 pl-5">
            <li>Hesabınızı açmak, toplantıyı kurmak ve sesinizi diğer katılımcılara iletmek: sözleşmenin kurulması ve ifası (KVKK m. 5/2-c).</li>
            <li>Güvenlik, kötüye kullanımın önlenmesi ve yasal yükümlülükler: hukuki yükümlülük ve meşru menfaat (m. 5/2-ç ve 5/2-f).</li>
            <li>Toplantı kaydı: kaydı başlatan çalışma alanının meşru menfaati ve katılımcılara yapılan bildirim (m. 5/2-f).</li>
          </ul>
        </Section>

        <Section title="5. Veriler nerede tutuluyor? (Yurt dışına aktarım)">
          <p>
            Hizmetin sunucuları <b>Almanya&apos;da</b> (Avrupa Birliği), Contabo GmbH&apos;nin veri merkezinde bulunur.
            Bu nedenle yukarıdaki veriler Türkiye dışında, Almanya&apos;da saklanır ve işlenir. Almanya&apos;daki sunucular
            Avrupa Birliği Genel Veri Koruma Tüzüğü&apos;ne (GDPR) tabidir.
          </p>
          <p>
            Bu aktarım, KVKK 9. maddesi uyarınca, sunucu hizmeti aldığımız şirketle imzalanan ve Kişisel Verileri Koruma
            Kurumu&apos;na bildirilen <b>standart sözleşme</b> güvencesine dayanır. Alan adı ve güvenlik hizmeti için
            Cloudflare kullanılır; trafik Cloudflare ağı üzerinden geçer.
          </p>
        </Section>

        <Section title="6. Verileri kimlerle paylaşıyoruz?">
          <ul className="list-disc space-y-1.5 pl-5">
            <li>Aynı toplantıdaki katılımcılar: adınız, sesiniz, paylaştığınız ekran ve sohbet mesajlarınız.</li>
            <li>Çalışma alanının üyeleri: kayıtlar ve planlı toplantı bilgileri.</li>
            <li>Altyapı sağlayıcıları: sunucu (Contabo GmbH, Almanya) ve ağ hizmeti (Cloudflare).</li>
            <li>Yetkili kamu kurumları: yasal zorunluluk hâlinde.</li>
          </ul>
          <p>Verileriniz satılmaz ve reklam amacıyla kullanılmaz.</p>
        </Section>

        <Section title="7. Ne kadar süre saklıyoruz?">
          <ul className="list-disc space-y-1.5 pl-5">
            <li>Hesap bilgileri: hesabınız açık olduğu sürece.</li>
            <li>Toplantı kayıtları: çalışma alanı silene kadar.</li>
            <li>Sohbet mesajları ve canlı ses: saklanmaz.</li>
            <li>Güvenlik kayıtları: yasal süreler boyunca.</li>
          </ul>
        </Section>

        <Section title="8. Çerezler">
          <p>
            Yalnızca oturumunuzu açık tutmak için zorunlu bir çerez kullanılır. Seçtiğiniz mikrofon ve yazdığınız ad,
            bir sonraki girişte kolaylık olsun diye yalnızca kendi tarayıcınızda saklanır. Reklam ya da takip çerezi yoktur.
          </p>
        </Section>

        <Section title="9. Haklarınız">
          <p>KVKK 11. maddesi uyarınca şu haklara sahipsiniz:</p>
          <ul className="list-disc space-y-1.5 pl-5">
            <li>Verilerinizin işlenip işlenmediğini öğrenmek ve bilgi istemek,</li>
            <li>Hangi amaçla işlendiğini ve yurt içinde ya da yurt dışında kimlere aktarıldığını öğrenmek,</li>
            <li>Eksik veya yanlışsa düzeltilmesini, gerekli değilse silinmesini istemek,</li>
            <li>Otomatik sistemlerle aleyhinize bir sonuç çıkarsa itiraz etmek,</li>
            <li>Kanuna aykırı işleme nedeniyle zarara uğrarsanız zararın giderilmesini istemek.</li>
          </ul>
          <p>Başvurularınızı veri sorumlusunun iletişim adresine yazılı olarak iletebilirsiniz. Başvurular en geç 30 gün içinde ücretsiz yanıtlanır.</p>
        </Section>
      </article>
    </main>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-2">
      <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
      {children}
    </section>
  );
}
