import Link from "next/link";
import { LegalPage, Section } from "@/components/LegalPage";

export const metadata = { title: "İletişim ve künye · Toplantı" };

/** Künye: AB'de (ör. Almanya TMG/DDG §5) ve 6563 sayılı Kanun'da hizmet sağlayıcının kimliği açıkça yazılmalı. */
export default function ContactPage() {
  return (
    <LegalPage title="İletişim ve künye">
      <Section title="Hizmet sağlayıcı">
        <dl className="grid grid-cols-[9rem_1fr] gap-x-4 gap-y-2" data-testid="imprint">
          <dt className="font-medium text-slate-900">Unvan</dt>
          <dd>Eklenecek</dd>
          <dt className="font-medium text-slate-900">Adres</dt>
          <dd>Eklenecek</dd>
          <dt className="font-medium text-slate-900">Vergi dairesi / no</dt>
          <dd>Eklenecek</dd>
          <dt className="font-medium text-slate-900">MERSİS no</dt>
          <dd>Eklenecek</dd>
          <dt className="font-medium text-slate-900">E-posta</dt>
          <dd>Eklenecek</dd>
          <dt className="font-medium text-slate-900">Alan adı</dt>
          <dd>toplanti.isindijitali.com.tr</dd>
        </dl>
      </Section>

      <Section title="Kişisel verilerle ilgili başvurular">
        <p>KVKK 11. madde kapsamındaki taleplerinizi yukarıdaki adrese yazılı olarak ya da e-posta ile iletebilirsiniz. En geç 30 gün içinde ücretsiz yanıt verilir. Ayrıntılar: <Link href="/gizlilik" className="underline">Gizlilik ve KVKK</Link>.</p>
      </Section>

      <Section title="Güvenlik açığı bildirimi">
        <p>
          Bir güvenlik açığı bulduysanız lütfen herkese açık paylaşmadan önce bize bildirin. Bildirim yolu{" "}
          <a href="/.well-known/security.txt" className="underline">security.txt</a> dosyasında yazar.
        </p>
      </Section>
    </LegalPage>
  );
}
