import { expect, test } from "@playwright/test";
import { newUserWithWorkspace, register } from "./helpers";

test("davet linki, moderatör yetkisi ve ücretsiz plan üye sınırı", async ({ browser }) => {
  test.setTimeout(240_000); // üretimde kayıt hız sınırı nedeniyle beklemeler olabilir
  const owner = await newUserWithWorkspace(browser, "Sahip Kişi", "Davet A.Ş.");
  const inviteUrl = (await owner.page.getByTestId("invite-url").textContent())!.trim();
  const invitePath = new URL(inviteUrl).pathname;

  // Yeni oda ekleme
  await owner.page.getByLabel("Yeni salon adı").fill("Haftalık satış");
  await owner.page.getByRole("button", { name: "Salon ekle" }).click();
  await expect(owner.page.getByTestId("room-list")).toContainText("Haftalık satış");

  // 2 üye katılabilir (sahip + 2 = 3)
  for (const name of ["Üye Bir", "Üye İki"]) {
    const ctx = await browser.newContext();
    const page = await ctx.newPage();
    await page.goto(invitePath);
    await expect(page.getByRole("heading", { name: "Davet A.Ş. sizi davet ediyor" })).toBeVisible();
    await page.getByRole("link", { name: "Giriş yap" }).click();
    await register(page, name, invitePath);
    await page.getByRole("button", { name: "Daveti kabul et" }).click();
    await expect(page.getByRole("heading", { name: "Davet A.Ş." })).toBeVisible();
    // Üye toplantıya moderatör olarak girer
    await page.getByRole("link", { name: "Başlat" }).first().click();
    await page.getByRole("button", { name: "Katıl" }).click();
    await expect(page.getByTestId("room-title")).toContainText("Davet A.Ş.");
    await expect(page.getByText("· moderatör")).toBeVisible();
    await page.getByTestId("leave").click();
    await ctx.close();
  }

  // 4. kişi giremez
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  await register(page, "Fazla Kişi", invitePath);
  await page.getByRole("button", { name: "Daveti kabul et" }).click();
  await expect(page.getByText("ücretsiz plandaki üye sınırına ulaştı")).toBeVisible();

  // Sahip panelinde 3 üye ve sınır uyarısı
  await owner.page.reload();
  await expect(owner.page.getByText("Üye sınırına ulaştınız")).toBeVisible();
});

test("bireysel kullanım: şirket kurmadan kişisel salon, sonra şirket ekleme", async ({ browser }) => {
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  await register(page, "Serbest Çalışan");
  await page.getByTestId("choose-personal").click();
  await expect(page.getByRole("heading", { name: "Kişisel alanım" })).toBeVisible();
  await expect(page.getByTestId("room-list")).toContainText("Kişisel salonum");
  await expect(page.getByText("Davet linki")).toHaveCount(0);

  // Kişisel odaya moderatör olarak girer
  await page.getByRole("link", { name: "Başlat" }).first().click();
  await page.getByRole("button", { name: "Katıl" }).click();
  await expect(page.getByText("· moderatör")).toBeVisible();
  await page.getByTestId("leave").click();

  // Sonradan şirket de ekleyebilir; ikinci kez bireysel seçmek yeni alan açmaz
  await page.goto("/panel/yeni");
  await expect(page.getByTestId("choose-personal")).toHaveText("Kişisel alanıma git");
  await page.getByLabel("Şirket adı").fill("Serbest Ltd.");
  await page.getByRole("button", { name: "Şirketi oluştur" }).click();
  await expect(page.getByRole("heading", { name: "Serbest Ltd." })).toBeVisible();
  await expect(page.getByRole("link", { name: "Kişisel", exact: true })).toBeVisible();
  await ctx.close();
});

test("sosyal giriş düğmeleri yalnızca ayarlı sağlayıcılar için görünür ve sağlayıcıya yönlendirir", async ({ page }) => {
  await page.goto("/giris");
  const google = page.getByTestId("social-google");
  test.skip((await google.count()) === 0, "GOOGLE_CLIENT_ID tanımlı değil");
  await expect(page.getByTestId("social-facebook")).toHaveCount(0);
  const [req] = await Promise.all([
    page.waitForRequest((r) => r.url().startsWith("https://accounts.google.com/"), { timeout: 15_000 }),
    google.click(),
  ]);
  expect(req.url()).toContain("redirect_uri=");
});
