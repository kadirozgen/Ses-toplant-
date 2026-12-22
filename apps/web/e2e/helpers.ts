import { expect, type Browser, type Page } from "@playwright/test";

export const uid = () => Math.random().toString(36).slice(2, 8);

export async function mailLink(page: Page, to: string, subject: string) {
  let link = "";
  await expect
    .poll(async () => {
      const mails = (await (await page.request.get(`/api/dev/mails?to=${encodeURIComponent(to)}`)).json()) as { subject: string; text: string }[];
      link = mails.filter((m) => m.subject === subject).at(-1)?.text.match(/https?:\/\/\S+/)?.[0] ?? "";
      return link;
    })
    .not.toBe("");
  return link;
}

export async function register(page: Page, name: string, next?: string, fixedEmail?: string) {
  const email = fixedEmail ?? `${name.toLowerCase().replace(/[^a-z]/g, "")}.${uid()}@example.com`;
  await page.goto(next ? `/giris?next=${encodeURIComponent(next)}` : "/giris");
  await page.getByLabel("E-posta").fill(email);
  await page.getByLabel("Şifre").fill("guvenli-sifre-123");
  const submit = page.getByRole("button", { name: "Devam et", exact: true });
  const limited = page.getByText("Çok fazla deneme yapıldı");
  const nameBox = page.getByLabel("Ad soyad");
  const checkMail = page.getByTestId("check-mail");
  // Üretimde Better Auth giriş/kayıt isteklerini sınırlar; sınıra takılırsak bekleyip yeniden dene
  for (let attempt = 0; attempt < 4; attempt++) {
    await submit.click();
    await expect(nameBox.or(limited).or(checkMail).first()).toBeVisible({ timeout: 15_000 });
    if ((await nameBox.isVisible()) && !(await nameBox.inputValue())) {
      await nameBox.fill(name);
      await submit.click();
    }
    await expect(checkMail.or(limited).first()).toBeVisible({ timeout: 15_000 });
    if (await checkMail.isVisible()) break;
    await page.waitForTimeout(11_000);
  }
  // E-postadaki doğrulama bağlantısı oturumu açıp istenen sayfaya götürür
  await page.goto(await mailLink(page, email, "E-posta adresinizi doğrulayın"));
  await page.waitForURL((u) => !u.pathname.startsWith("/api/") && !u.pathname.startsWith("/giris"));
  return email;
}

export async function newUserWithWorkspace(browser: Browser, name = "Kadir Test", company = "Test A.Ş.", opts: { lobby?: boolean } = {}) {
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  const email = await register(page, name);
  await expect(page.getByRole("heading", { name: "Nasıl kullanacaksın?" })).toBeVisible();
  await page.getByLabel("Şirket adı").fill(company);
  await page.getByRole("button", { name: "Şirketi oluştur" }).click();
  await expect(page.getByRole("heading", { name: company })).toBeVisible();
  // Testlerin çoğunda misafir doğrudan girsin; bekleme salonu ayrı testte
  if (!opts.lobby) {
    await page.getByTestId("lobby-toggle").first().click();
    await expect(page.getByText("Kapalı. Misafirler linkle doğrudan girer.").first()).toBeVisible();
  }
  const roomUrl = (await page.getByTestId("room-url").first().textContent())!.trim();
  return { ctx, page, email, roomUrl, roomPath: new URL(roomUrl).pathname };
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
