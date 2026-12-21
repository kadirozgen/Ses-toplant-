import { expect, type Browser, type Page } from "@playwright/test";

export const uid = () => Math.random().toString(36).slice(2, 8);

export async function register(page: Page, name: string, next?: string) {
  const email = `${name.toLowerCase().replace(/[^a-z]/g, "")}.${uid()}@example.com`;
  await page.goto(next ? `/kayit?next=${encodeURIComponent(next)}` : "/kayit");
  await page.getByLabel("Ad soyad").fill(name);
  await page.getByLabel("E-posta").fill(email);
  await page.getByLabel("Şifre").fill("guvenli-sifre-123");
  // Üretimde Better Auth kayıt isteklerini sınırlar; sınıra takılırsak bekleyip yeniden dene
  for (let attempt = 0; attempt < 4; attempt++) {
    await page.getByRole("button", { name: "Hesap oluştur" }).click();
    const limited = page.getByText("Çok fazla deneme yapıldı");
    const done = await Promise.race([
      page.waitForURL((u) => !u.pathname.startsWith("/kayit"), { timeout: 15_000 }).then(() => true),
      limited.waitFor({ timeout: 15_000 }).then(() => false),
    ]);
    if (done) break;
    await page.waitForTimeout(11_000);
  }
  return email;
}

export async function newUserWithWorkspace(browser: Browser, name = "Kadir Test", company = "Test A.Ş.", opts: { lobby?: boolean } = {}) {
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  await register(page, name);
  await expect(page.getByRole("heading", { name: "Nasıl kullanacaksın?" })).toBeVisible();
  await page.getByLabel("Şirket adı").fill(company);
  await page.getByRole("button", { name: "Şirketi oluştur" }).click();
  await expect(page.getByRole("heading", { name: company })).toBeVisible();
  // Testlerin çoğunda misafir doğrudan girsin; bekleme odası ayrı testte
  if (!opts.lobby) {
    await page.getByTestId("lobby-toggle").first().click();
    await expect(page.getByText("Kapalı. Misafirler linkle doğrudan girer.").first()).toBeVisible();
  }
  const roomUrl = (await page.getByTestId("room-url").first().textContent())!.trim();
  return { ctx, page, roomUrl, roomPath: new URL(roomUrl).pathname };
}

export async function joinMeeting(page: Page, path: string, name?: string) {
  await page.goto(path);
  if (name) await page.getByLabel("Adınız").fill(name);
  await page.getByRole("button", { name: "Katıl" }).click();
  await expect(page.getByTestId("room-title")).toBeVisible();
}

/** Moderatör, katılımcı listesindeki kişinin "Yönet" menüsünden bir işlem seçer */
export async function modAction(page: Page, name: string, act: string) {
  const row = page.locator(`[data-testid="participant-row"][data-name="${name}"]`);
  await row.getByTestId("participant-menu").click();
  await page.getByTestId(`act-${act}`).click();
}

/** Moderatörün "Yönetim" menüsünden bir ayar ya da işlem */
export async function hostMenu(page: Page, testId: string) {
  await page.getByTestId("host-menu").click();
  await page.getByTestId(testId).click();
  await page.keyboard.press("Escape");
}
