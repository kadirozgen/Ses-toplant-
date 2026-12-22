import Link from "next/link";
import { LegalPage, Section } from "@/components/LegalPage";
import { PLANS } from "@kobi/shared";

export const metadata = { title: "Kullanım koşulları", description: "Online Sohbet Toplantı hizmetinin kullanım koşulları.", alternates: { canonical: "/kullanim-kosullari" } };

export default function TermsPage() {
  const free = PLANS.free;
  return (
    <LegalPage title="Kullanım koşulları">
      <p>Bu koşullar, Online Sohbet Toplantı hizmetini (sesli ve görüntülü iş toplantısı) kullanan herkes için geçerlidir. Hizmeti kullanarak bu koşulları kabul etmiş olursunuz.</p>

      <Section title="1. Hizmet">
        <p>Online Sohbet Toplantı; hesap açan kullanıcılara toplantı salonu, moderatör araçları, toplantı kaydı ve planlı toplantı sunar. Misafirler hesap açmadan, kendilerine gönderilen linkle katılabilir.</p>
      </Section>

      <Section title="2. Hesap">
        <ul className="list-disc space-y-1.5 pl-5">
          <li>Hesap bilgilerinizin doğru olmasından ve şifrenizi kimseyle paylaşmamaktan siz sorumlusunuz.</li>
          <li>Moderatör linki, alan herkese moderatör yetkisi verir; yalnızca güvendiğiniz kişilere verin.</li>
        </ul>
      </Section>

      <Section title="3. Kurallar">
        <p>Hizmeti kullanırken şunları yapmamayı kabul edersiniz:</p>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>Yasalara aykırı, hakaret içeren ya da başkasının haklarını çiğneyen içerik paylaşmak,</li>
          <li>Katılımcılara haber vermeden toplantıyı başka araçlarla kaydetmek,</li>
          <li>Sistemi bozmaya, aşırı yüklemeye ya da başkalarının hesabına girmeye çalışmak.</li>
        </ul>
      </Section>

      <Section title="4. Toplantı kaydı">
        <p>Kaydı yalnızca moderatör başlatır ve kayıt sürerken herkes ekranda &quot;KAYIT&quot; işaretini görür. Kayıt yapan moderatör, katılımcıları önceden bilgilendirmekle yükümlüdür. Bir kayıt en çok 2 saat sürer ve 24 saat sonra silinir. Moderatör kaydı paylaşırsa, paylaşımdan kendisi sorumludur.</p>
      </Section>

      <Section title="5. Ücretsiz ve Premium plan">
        <p>Ücretsiz planda bir toplantı en fazla {free.maxMeetingMinutes} dakika sürer ve en fazla {free.maxParticipants} kişi katılır. Premium plan ücreti ve ödeme koşulları, ödeme açıldığında ayrıca bildirilecektir.</p>
      </Section>

      <Section title="6. Hizmetin sürekliliği">
        <p>Hizmeti kesintisiz sunmaya çalışırız; ancak bakım, internet kesintisi ya da elimizde olmayan nedenlerle kısa kesintiler olabilir. Önemli değişiklikleri önceden duyururuz.</p>
      </Section>

      <Section title="7. Sorumluluk">
        <p>Toplantılarda konuşulan ve paylaşılan içerikten paylaşan kullanıcı sorumludur. Yasaların izin verdiği ölçüde, hizmetin kullanılmasından doğan dolaylı zararlardan sorumlu değiliz.</p>
      </Section>

      <Section title="8. Hesabın kapatılması">
        <p>Hesabınızı istediğiniz zaman kapatabilirsiniz. Bu koşullara ağır şekilde aykırı davranan hesapları uyararak kapatabiliriz.</p>
      </Section>

      <Section title="9. Uygulanacak hukuk">
        <p>Bu koşullara Türkiye Cumhuriyeti hukuku uygulanır. Tüketiciler, 6502 sayılı Kanun kapsamındaki tüketici hakem heyeti ve tüketici mahkemelerine başvurabilir.</p>
      </Section>

      <p>Sorularınız için <Link href="/iletisim" className="underline">İletişim</Link> sayfasına bakın. Kişisel veriler için <Link href="/gizlilik" className="underline">Gizlilik ve KVKK</Link>.</p>
    </LegalPage>
  );
}
