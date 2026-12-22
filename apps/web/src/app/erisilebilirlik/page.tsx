import Link from "next/link";
import { LegalPage, Section } from "@/components/LegalPage";

export const metadata = { title: "Erişilebilirlik beyanı", description: "Online Sohbet Toplantı'nın erişilebilirlik hedefi (WCAG 2.1 AA) ve bilinen eksikler.", alternates: { canonical: "/erisilebilirlik" } };

/** Avrupa Erişilebilirlik Yasası (AB 2019/882) ve EN 301 549 / WCAG 2.1 AA hedefi */
export default function AccessibilityPage() {
  return (
    <LegalPage title="Erişilebilirlik beyanı" draft={false}>
      <p>Online Sohbet Toplantı&apos;yı herkesin, özellikle teknolojiyle arası iyi olmayanların da rahat kullanabilmesi için tasarlıyoruz. Hedefimiz WCAG 2.1 AA düzeyidir (Avrupa standardı EN 301 549).</p>

      <Section title="Neler yaptık">
        <ul className="list-disc space-y-1.5 pl-5">
          <li>Büyük düğmeler ve her düğmenin üzerinde yazılı açıklama (yalnız simge yok),</li>
          <li>Sade Türkçe, az seçenek, okunaklı yazı boyutu ve yüksek renk karşıtlığı,</li>
          <li>Klavyeyle kullanım ve ekran okuyucu etiketleri,</li>
          <li>Telefon, tablet ve bilgisayarda aynı düzen; uygulama indirmeden tarayıcıdan çalışır.</li>
        </ul>
      </Section>

      <Section title="Bilinen eksikler">
        <ul className="list-disc space-y-1.5 pl-5">
          <li>Toplantıda canlı altyazı yoktur.</li>
          <li>Ekran paylaşımı yalnız bilgisayar tarayıcısından yapılabilir; telefonda izlenir.</li>
        </ul>
      </Section>

      <Section title="Bize bildirin">
        <p>Kullanırken zorlandığınız bir yer olursa <Link href="/iletisim" className="underline">İletişim</Link> sayfasındaki adresten yazın; en kısa sürede düzeltmeye çalışırız.</p>
      </Section>
    </LegalPage>
  );
}
