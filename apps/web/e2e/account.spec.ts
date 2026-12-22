import { expect, test } from "@playwright/test";
import { register, uid } from "./helpers";

type Mail = { to: string; subject: string; text: string };
async function lastLink(request: import("@playwright/test").APIRequestContext, to: string, subject: string) {
  let link = "";
  await expect
    .poll(async () => {
      const mails = (await (await request.get(`/api/dev/mails?to=${encodeURIComponent(to)}`)).json()) as Mail[];
      const m = mails.filter((x) => x.subject === subject).at(-1);
      link = m?.text.match(/https?:\/\/\S+/)?.[0] ?? "";
      return link;
    })
    .not.toBe("");
  return link;
}

test("e-posta doğrulanmadan girilemez; doğrulama ve şifremi unuttum", async ({ page, browser }) => {
  // Doğrulamadan giriş yok: e-posta yeniden gider
  const fresh = `yeni.${uid()}@example.com`;
  await page.goto("/giris");
  await page.getByLabel("E-posta").fill(fresh);
  await page.getByLabel("Şifre").fill("guvenli-sifre-123");
  await page.getByRole("button", { name: "Devam et", exact: true }).click();
  await page.getByLabel("Ad soyad").fill("Yeni Kisi");
  await page.getByRole("button", { name: "Devam et", exact: true }).click();
  await expect(page.getByTestId("check-mail")).toBeVisible();
  await page.goto("/panel");
  await expect(page).toHaveURL(/\/giris/);
  await page.getByLabel("E-posta").fill(fresh);
  await page.getByLabel("Şifre").fill("guvenli-sifre-123");
  await page.getByRole("button", { name: "Devam et", exact: true }).click();
  await expect(page.getByTestId("check-mail")).toBeVisible();

  // Google hesabı bağlanamadıysa nedeni yazar
  await page.goto("/giris?hata=sosyal&error=account_not_linked");
  await expect(page.getByText("e-posta henüz doğrulanmamış")).toBeVisible();

  const email = await register(page, "Sifre Kisi");
  await page.getByTestId("choose-personal").click();
  await expect(page.getByRole("heading", { name: "Kişisel alanım" })).toBeVisible();
  await expect(page.getByTestId("verify-banner")).toHaveCount(0);

  // Şifremi unuttum (başka tarayıcıdan)
  const ctx = await browser.newContext();
  const p = await ctx.newPage();
  await p.goto("/giris");
  await p.getByRole("link", { name: "Şifremi unuttum" }).click();
  await p.waitForURL("**/sifremi-unuttum");
  await p.waitForLoadState("networkidle");
  await p.getByLabel("E-posta").fill(email);
  await p.getByRole("button", { name: "Bağlantı gönder" }).click();
  await expect(p.getByTestId("reset-sent")).toBeVisible();
  const reset = await lastLink(p.request, email, "Şifrenizi yenileyin");
  await p.goto(reset);
  await expect(p.getByRole("heading", { name: "Yeni şifre belirleyin" })).toBeVisible();
  await p.waitForLoadState("networkidle");
  await p.getByLabel("Yeni şifre", { exact: true }).fill("yepyeni-sifre-456");
  await p.getByLabel("Yeni şifre (tekrar)").fill("yepyeni-sifre-456");
  await p.getByRole("button", { name: "Şifremi kaydet" }).click();
  await expect(p.getByTestId("password-changed")).toBeVisible();

  // Eski şifre çalışmaz, yeni şifre çalışır
  await p.getByLabel("E-posta").fill(email);
  await p.getByLabel("Şifre").fill("guvenli-sifre-123");
  await p.getByRole("button", { name: "Devam et", exact: true }).click();
  await expect(p.getByTestId("new-account")).toBeVisible();
  await p.getByLabel("Şifre").fill("yepyeni-sifre-456");
  await p.getByRole("button", { name: "Devam et", exact: true }).click();
  await expect(p.getByRole("heading", { name: "Kişisel alanım" })).toBeVisible();

  // Aynı bağlantı ikinci kez kullanılamaz
  await p.goto(reset);
  await expect(p.getByText("Bağlantının süresi dolmuş")).toBeVisible();
  await ctx.close();
});
