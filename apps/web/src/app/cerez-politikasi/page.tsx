import Link from "next/link";
import { LegalPage, Section } from "@/components/LegalPage";

export const metadata = { title: "Çerez politikası", description: "Online Sohbet Toplantı yalnızca zorunlu çerez kullanır; reklam ve takip çerezi yoktur.", alternates: { canonical: "/cerez-politikasi" } };

const ITEMS = [
  { name: "__Secure-better-auth.session_token", kind: "Çerez (zorunlu)", why: "Giriş yaptığınızı hatırlar. Olmazsa her sayfada yeniden giriş gerekir.", time: "7 gün ya da çıkış yapana kadar" },
  { name: "toplanti:name", kind: "Tarayıcı belleği", why: "Toplantıya girerken yazdığınız ad bir dahaki sefere hazır gelsin.", time: "Siz silene kadar" },
  { name: "toplanti:mic", kind: "Tarayıcı belleği", why: "Seçtiğiniz mikrofon hatırlansın.", time: "Siz silene kadar" },
  { name: "toplanti:passes", kind: "Tarayıcı belleği", why: "Moderatör sizi bir kez içeri aldıysa bekleme salonunda tekrar beklemeyin.", time: "Siz silene kadar" },
  { name: "toplanti:install-dismissed", kind: "Tarayıcı belleği", why: "\"Uygulamayı yükle\" uyarısını kapattıysanız 7 gün tekrar göstermemek için.", time: "7 gün" },
  { name: "toplanti:cookie-consent", kind: "Tarayıcı belleği", why: "Çerez izni kutusunda verdiğiniz cevabı hatırlar.", time: "Siz silene kadar" },
];

const ANALYTICS = [
  { name: "_ga, _ga_*", kind: "Çerez (izne bağlı)", why: "Google Analytics: sayfaların kaç kez ziyaret edildiğini ölçer. IP adresi kısaltılır, reklam için kullanılmaz.", time: "En fazla 2 yıl" },
];

export default function CookiePage() {
  const analytics = !!process.env.NEXT_PUBLIC_GA_ID;
  const rows = analytics ? [...ITEMS, ...ANALYTICS] : ITEMS;
  return (
    <LegalPage title="Çerez politikası">
      {analytics ? (
        <p>
          Online Sohbet Toplantı, hizmetin çalışması için <b>zorunlu</b> çerezler ve tarayıcı belleği kullanır; bunlar için izin gerekmez.
          Ziyaret sayısını ölçmek için Google Analytics çerezleri ise <b>yalnızca siz &quot;Kabul et&quot; derseniz</b> kullanılır
          (KVKK Kurulu çerez rehberi ve AB ePrivacy Yönergesi md. 5/3). Reklam ya da takip çerezi yoktur. Toplantı ve panel
          sayfalarında hiç ölçüm yapılmaz. Kararınızı sayfanın altındaki &quot;Çerez ayarları&quot; ile istediğiniz zaman değiştirebilirsiniz.
        </p>
      ) : (
        <p>
          Online Sohbet Toplantı yalnızca hizmetin çalışması için <b>zorunlu</b> çerez ve tarayıcı belleği kullanır. Reklam, analiz ya da takip
          çerezi <b>yoktur</b>; bu yüzden size çerez onayı sorulmaz (AB ePrivacy Yönergesi md. 5/3 ve KVKK Kurulu çerez rehberi:
          zorunlu çerezler için açık rıza gerekmez).
        </p>
      )}

      <Section title="Kullandıklarımız">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[34rem] text-left text-sm" data-testid="cookie-table">
            <thead className="border-b border-slate-200 text-slate-900">
              <tr>
                <th className="py-2 pr-3">Ad</th>
                <th className="py-2 pr-3">Türü</th>
                <th className="py-2 pr-3">Ne işe yarar</th>
                <th className="py-2">Süresi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((i) => (
                <tr key={i.name}>
                  <td className="py-2 pr-3 font-mono text-xs">{i.name}</td>
                  <td className="py-2 pr-3">{i.kind}</td>
                  <td className="py-2 pr-3">{i.why}</td>
                  <td className="py-2">{i.time}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <Section title="Üçüncü taraflar">
        {analytics ? (
          <p>İzin verirseniz Google Analytics (Google Ireland Ltd. / Google LLC) kodu yüklenir; ölçüm verileri yurt dışındaki Google sunucularına aktarılabilir. Reklam ve sosyal medya kodu yoktur.</p>
        ) : (
          <p>Sayfalarımızda dışarıdan yüklenen reklam, sosyal medya ya da istatistik kodu yoktur.</p>
        )}
        <p>Site, güvenlik ve hız için Cloudflare üzerinden sunulur; Cloudflare saldırı önleme amacıyla teknik bir çerez koyabilir.</p>
      </Section>

      <Section title="Nasıl silerim?">
        <p>Tarayıcınızın ayarlarından bu site için &quot;çerezleri ve site verilerini temizle&quot; seçeneğiyle hepsini silebilirsiniz. Silerseniz yeniden giriş yapmanız gerekir.</p>
        <p>Kişisel verilerle ilgili ayrıntılar için <Link href="/gizlilik" className="underline">Gizlilik ve KVKK</Link> sayfasına bakın.</p>
      </Section>
    </LegalPage>
  );
}
