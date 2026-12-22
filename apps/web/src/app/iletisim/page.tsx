import Link from "next/link";
import { LegalPage, Section } from "@/components/LegalPage";
import { COMPANY } from "@/lib/company";

export const metadata = { title: "İletişim ve künye", description: "Online Sohbet Toplantı hizmet sağlayıcısı: Akıllı Sulama Sistemleri ve Otomasyonları Tic. Ltd. Şti., Alanya / Antalya. İletişim ve KVKK başvuruları.", alternates: { canonical: "/iletisim" } };

/** Künye: AB'de (ör. Almanya TMG/DDG §5) ve 6563 sayılı Kanun'da hizmet sağlayıcının kimliği açıkça yazılmalı. */
export default function ContactPage() {
  return (
    <LegalPage title="İletişim ve künye">
      <Section title="Hizmet sağlayıcı">
        <dl className="grid grid-cols-1 gap-x-4 gap-y-1 sm:grid-cols-[10rem_1fr] sm:gap-y-2" data-testid="imprint">
          <dt className="font-medium text-slate-900">Unvan</dt>
          <dd className="mb-2 sm:mb-0">{COMPANY.name}</dd>
          <dt className="font-medium text-slate-900">Adres</dt>
          <dd className="mb-2 sm:mb-0">{COMPANY.address}</dd>
          <dt className="font-medium text-slate-900">Vergi dairesi / no</dt>
          <dd className="mb-2 sm:mb-0">{COMPANY.taxOffice} / {COMPANY.taxNumber}</dd>
          {COMPANY.mersis && (
            <>
              <dt className="font-medium text-slate-900">MERSİS no</dt>
              <dd className="mb-2 sm:mb-0">{COMPANY.mersis}</dd>
              <dt className="font-medium text-slate-900">Ticaret sicili</dt>
              <dd className="mb-2 sm:mb-0">{COMPANY.registry} / {COMPANY.registryNo}</dd>
            </>
          )}
          <dt className="font-medium text-slate-900">E-posta</dt>
          <dd className="mb-2 sm:mb-0"><a href={`mailto:${COMPANY.email}`} className="underline">{COMPANY.email}</a></dd>
          <dt className="font-medium text-slate-900">Alan adı</dt>
          <dd>{COMPANY.domain}</dd>
        </dl>
      </Section>

      <Section title="Kişisel verilerle ilgili başvurular">
        <p>KVKK 11. madde kapsamındaki taleplerinizi yukarıdaki adrese yazılı olarak ya da <a href={`mailto:${COMPANY.email}`} className="underline">{COMPANY.email}</a> adresine e-posta ile iletebilirsiniz. En geç 30 gün içinde ücretsiz yanıt verilir. Ayrıntılar: <Link href="/gizlilik" className="underline">Gizlilik ve KVKK</Link>.</p>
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
