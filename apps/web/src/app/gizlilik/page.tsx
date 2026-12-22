import Link from "next/link";
import { LegalPage, Section } from "@/components/LegalPage";
import { COMPANY } from "@/lib/company";

export const metadata = { title: "Gizlilik ve KVKK aydınlatma metni", description: "Online Sohbet Toplantı hizmetinde kişisel verilerin nasıl işlendiği: KVKK aydınlatma metni, yurt dışı aktarım, haklarınız.", alternates: { canonical: "/gizlilik" } };

export default function PrivacyPage() {
  return (
    <LegalPage title="Kişisel Verilerin Korunması Aydınlatma Metni" draft={false}>

        <p>
          Bu metin, 6698 sayılı Kişisel Verilerin Korunması Kanunu (&quot;KVKK&quot;) 10. maddesi uyarınca, Online Sohbet Toplantı hizmetini
          (toplanti.isindijitali.com.tr) kullanırken kişisel verilerinizin nasıl işlendiğini anlatır.
        </p>

        <Section title="1. Veri sorumlusu">
          <p>
            Veri sorumlusu <b>{COMPANY.name}</b>&apos;dir. Adres: {COMPANY.address}. Vergi: {COMPANY.taxOffice} V.D. {COMPANY.taxNumber}. E-posta:{" "}
            <a href={`mailto:${COMPANY.email}`} className="underline">{COMPANY.email}</a>
          </p>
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

        <Section title="Google ile giriş yaparsanız">
          <p>&quot;Google ile devam et&quot; düğmesini kullanırsanız Google hesabınızdan yalnızca şu bilgileri alırız:</p>
          <ul className="list-disc space-y-1.5 pl-5">
            <li><b>Ad soyad:</b> panelde ve toplantılarda adınızı göstermek için.</li>
            <li><b>E-posta adresi:</b> hesabınızı açmak, sizi tanımak ve hesapla ilgili e-postaları göndermek için.</li>
            <li><b>Profil fotoğrafı bağlantısı:</b> hesap profilinizin bir parçası olarak saklanır.</li>
          </ul>
          <p>
            Google hesabınızdaki e-postalarınıza, dosyalarınıza, takviminize ya da kişilerinize erişmeyiz. Google şifrenizi görmeyiz.
            Bu bilgiler yalnızca giriş yapmanız ve hizmeti kullanmanız için işlenir; satılmaz, reklam için kullanılmaz, yapay zekâ eğitiminde kullanılmaz.
            Sunucumuzda (Almanya) saklanır ve bu metnin 6. bölümünde sayılanlar dışında kimseye aktarılmaz.
          </p>
          <p>
            Hesabınızı ve Google&apos;dan alınan bilgilerinizi sildirmek için{" "}
            <a href={`mailto:${COMPANY.email}`} className="underline">{COMPANY.email}</a> adresine yazın; en geç 30 gün içinde sileriz.
            Uygulamanın erişimini Google hesabınızın &quot;Üçüncü taraf bağlantıları&quot; bölümünden de kaldırabilirsiniz.
          </p>
        </Section>

        <Section title="3. Toplantı kaydı hakkında">
          <p>
            Kaydı yalnızca toplantının moderatörü başlatabilir. Kayıt başladığında tüm katılımcılara bildirim gösterilir ve
            kayıt süresince ekranın üstünde kırmızı &quot;KAYIT&quot; işareti görünür. Kaydedilmek istemeyen katılımcı
            toplantıdan ayrılabilir. Kayıtlara ilgili çalışma alanının üyeleri ve üyelerin paylaşım linki gönderdiği kişiler erişebilir; üyeler kayıtları istedikleri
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
            Bu aktarım için KVKK 9. maddesinde öngörülen <b>standart sözleşme</b> ve Kişisel Verileri Koruma Kurumu&apos;na
            bildirim süreci henüz tamamlanmamıştır. Alan adı ve güvenlik hizmeti için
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
            <li>Toplantı kayıtları: kayıt bittikten 24 saat sonra kendiliğinden silinir; çalışma alanı daha önce de silebilir. Bir kayıt en çok 2 saat sürer.</li>
            <li>Sohbet mesajları ve canlı ses: saklanmaz.</li>
            <li>Güvenlik kayıtları: yasal süreler boyunca.</li>
          </ul>
        </Section>

        <Section title="8. Çerezler">
          <p>
            Yalnızca oturumunuzu açık tutmak için zorunlu bir çerez kullanılır. Seçtiğiniz mikrofon ve yazdığınız ad,
            bir sonraki girişte kolaylık olsun diye yalnızca kendi tarayıcınızda saklanır. Reklam çerezi yoktur. Ziyaret istatistiği (Google Analytics) yalnızca çerez izni kutusunda &quot;Kabul et&quot; derseniz çalışır. Tam liste: <Link href="/cerez-politikasi" className="underline">Çerez politikası</Link>.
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
          <p>Başvurularınızı <Link href="/iletisim" className="underline">İletişim ve künye</Link> sayfasındaki adrese yazılı olarak iletebilirsiniz. Başvurular en geç 30 gün içinde ücretsiz yanıtlanır.</p>
        </Section>
    </LegalPage>
  );
}
