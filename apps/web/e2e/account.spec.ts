import { expect, test } from "@playwright/test";
import { register } from "./helpers";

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

test("e-posta doğrulama ve şifremi unuttum", async ({ page, browser }) => {
  const email = await register(page, "Sifre Kisi");
  await page.getByTestId("choose-personal").click();
  await expect(page.getByTestId("verify-banner")).toBeVisible();

  // Doğrulama e-postası geldi, bağlantıya basınca uyarı kaybolur
  const verify = await lastLink(page.request, email, "E-posta adresinizi doğrulayın");
  await page.goto(verify);
  await page.goto("/panel");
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
  await p.getByRole("button", { name: "Giriş yap" }).click();
  await expect(p.getByText("E-posta ya da şifre hatalı.")).toBeVisible();
  await p.getByLabel("Şifre").fill("yepyeni-sifre-456");
  await p.getByRole("button", { name: "Giriş yap" }).click();
  await expect(p.getByRole("heading", { name: "Kişisel alanım" })).toBeVisible();

  // Aynı bağlantı ikinci kez kullanılamaz
  await p.goto(reset);
  await expect(p.getByText("Bağlantının süresi dolmuş")).toBeVisible();
  await ctx.close();
});
