import { expect, test } from "@playwright/test";
import { newUserWithWorkspace } from "./helpers";

const PAGES = [
  ["/gizlilik", "Kişisel Verilerin Korunması Aydınlatma Metni"],
  ["/cerez-politikasi", "Çerez politikası"],
  ["/kullanim-kosullari", "Kullanım koşulları"],
  ["/erisilebilirlik", "Erişilebilirlik beyanı"],
  ["/iletisim", "İletişim ve künye"],
] as const;

test("yasal sayfalar açılır ve her birinin altında yasal bağlantılar var", async ({ page }) => {
  for (const [path, title] of PAGES) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
    await expect(page.getByTestId("site-footer").getByRole("link")).toHaveCount(5);
  }
  await page.goto("/");
  await page.getByTestId("site-footer").getByRole("link", { name: "Çerez politikası" }).click();
  await expect(page.getByTestId("cookie-table")).toContainText("toplanti:passes");
  await page.goto("/iletisim");
  await expect(page.getByTestId("imprint")).toContainText("0025113206600001");
});

test("security.txt, robots.txt ve sitemap.xml yayında", async ({ request }) => {
  const sec = await request.get("/.well-known/security.txt");
  expect(sec.ok()).toBe(true);
  expect(await sec.text()).toContain("Contact:");
  const robots = await (await request.get("/robots.txt")).text();
  expect(robots).toContain("Disallow: /panel");
  expect(robots).toContain("Sitemap:");
  const map = await (await request.get("/sitemap.xml")).text();
  expect(map).toContain("/kullanim-kosullari");
});

test("SEO: başlık, açıklama, paylaşım kartı, yapılandırılmış veri; özel sayfalar dizine girmez", async ({ page, request }) => {
  await page.goto("/");
  await expect(page).toHaveTitle(/Toplantı/);
  expect(await page.locator('meta[name="description"]').getAttribute("content")).toContain("WhatsApp");
  expect(await page.locator('meta[property="og:image"]').getAttribute("content")).toContain("/opengraph-image");
  expect(await page.locator('meta[name="geo.region"]').getAttribute("content")).toBe("TR-07");
  const ld = JSON.parse((await page.locator('script[type="application/ld+json"]').first().textContent())!);
  const types = ld["@graph"].map((g: { "@type": string }) => g["@type"]);
  expect(types).toEqual(expect.arrayContaining(["Organization", "WebSite", "SoftwareApplication", "FAQPage"]));

  const og = await request.get("/opengraph-image");
  expect(og.headers()["content-type"]).toContain("image/png");
  expect(await (await request.get("/llms.txt")).text()).toContain("# Online Sohbet Toplantı");

  // Eski kayıt adresi giriş sayfasına gider, "next" korunur
  await page.goto("/kayit?next=/panel/yeni");
  await expect(page).toHaveURL(/\/giris\?next=%2Fpanel%2Fyeni$/);
  await expect(page).toHaveTitle("Giriş yap · Online Sohbet Toplantı");
});

test("SEO: toplantı ve panel sayfaları arama motorlarına kapalı", async ({ browser }) => {
  const host = await newUserWithWorkspace(browser, "Seo Sahibi", "Seo A.Ş.");
  expect(await host.page.locator('meta[name="robots"]').getAttribute("content")).toContain("noindex");
  await host.page.goto(host.roomPath);
  expect(await host.page.locator('meta[name="robots"]').getAttribute("content")).toContain("noindex");
});

test("çerez izni: Analytics yalnız Kabul edilince yüklenir, Reddet'te hiç yüklenmez; toplantı sayfasında kutu çıkmaz", async ({ browser }) => {
  const empty = { cookies: [], origins: [] };
  const ctx = await browser.newContext({ storageState: empty });
  const page = await ctx.newPage();
  await page.route("**/googletagmanager.com/**", (r) => r.fulfill({ status: 200, body: "" }));
  await page.goto("/");
  await expect(page.getByTestId("cookie-consent")).toBeVisible();
  await page.getByTestId("consent-deny").click();
  await expect(page.getByTestId("cookie-consent")).toBeHidden();
  await page.reload();
  await expect(page.getByTestId("cookie-consent")).toBeHidden();
  expect(await page.locator('script[src*="googletagmanager"]').count()).toBe(0);

  // Altbilgiden yeniden açılır, kabul edilince yüklenir
  await page.getByRole("button", { name: "Çerez ayarları" }).click();
  await page.getByTestId("consent-accept").click();
  await expect(page.locator('script[src*="googletagmanager"]')).toHaveCount(1);

  // Toplantı sayfasında kutu ve ölçüm yok
  const fresh = await browser.newContext({ storageState: empty });
  const host = await newUserWithWorkspace(browser, "Cerez Sahibi", "Çerez A.Ş.");
  const g = await fresh.newPage();
  await g.goto(host.roomPath);
  await expect(g.getByLabel("Adınız")).toBeVisible();
  await expect(g.getByTestId("cookie-consent")).toHaveCount(0);
});
