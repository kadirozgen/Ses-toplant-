import { expect, test } from "@playwright/test";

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
