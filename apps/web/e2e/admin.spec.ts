import { expect, test } from "@playwright/test";
import { newUserWithWorkspace, register, uid } from "./helpers";

// Sunucu ADMIN_EMAILS=yonetici@example.com ile çalıştırılmalı
const ADMIN = "yonetici@example.com";

test("yönetici paneli: yalnız yönetici girer; engelleme girişi ve salonu kapatır, silme kullanıcıyı kaldırır", async ({ browser }) => {
  const victim = await newUserWithWorkspace(browser, "Engel Kisi", `Engel ${uid()}`);
  expect((await victim.page.goto("/yonetim"))!.status()).toBe(404);

  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  await register(page, "Site Yonetici", "/panel", ADMIN);
  await page.goto("/yonetim");
  await expect(page.getByRole("heading", { level: 1, name: "Yönetici paneli" })).toBeVisible();
  page.on("dialog", (d) => d.accept());

  const email = victim.email;
  await page.goto(`/yonetim?ara=${encodeURIComponent(email)}`);
  const row = page.getByTestId("admin-users").locator("li").filter({ hasText: email });
  await row.getByRole("button", { name: "Engelle" }).click();
  await expect(row).toContainText("(engelli)");
  // Oturumu düşer, salon linki çalışmaz
  await victim.page.goto("/panel");
  await expect(victim.page).toHaveURL(/\/giris/);
  expect((await victim.page.goto(victim.roomPath))!.status()).toBe(404);

  await row.getByRole("button", { name: "Engeli kaldır" }).click();
  await expect(row).not.toContainText("(engelli)");
  expect((await victim.page.goto(victim.roomPath))!.status()).toBe(200);

  // Site moderatörü: engelleyebilir, silemez, alanları ve kayıtları görmez
  const helper = await newUserWithWorkspace(browser, "Yardimci Kisi", `Yardim ${uid()}`);
  await page.goto(`/yonetim?ara=${encodeURIComponent(helper.email)}`);
  const helperRow = page.getByTestId("admin-users").locator("li").filter({ hasText: helper.email });
  await helperRow.getByRole("button", { name: "Moderatör yap" }).click();
  await expect(helperRow).toContainText("(site moderatörü)");
  await helper.page.goto(`/yonetim?ara=${encodeURIComponent(email)}`);
  const seen = helper.page.getByTestId("admin-users").locator("li").filter({ hasText: email });
  await expect(seen.getByRole("button", { name: "Engelle" })).toBeVisible();
  await expect(seen.getByRole("button", { name: "Sil" })).toHaveCount(0);
  await expect(helper.page.getByTestId("admin-workspaces")).toHaveCount(0);
  await expect(helper.page.getByTestId("admin-recordings")).toHaveCount(0);
  await helper.page.goto(`/yonetim?ara=${encodeURIComponent(ADMIN)}`);
  await expect(helper.page.getByTestId("admin-users").getByRole("button")).toHaveCount(0);
  await helperRow.getByRole("button", { name: "Moderatörlüğü al" }).click();
  await expect(helperRow).not.toContainText("(site moderatörü)");
  expect((await helper.page.goto("/yonetim"))!.status()).toBe(404);

  await page.goto(`/yonetim?ara=${encodeURIComponent(email)}`);
  await row.getByRole("button", { name: "Sil" }).click();
  await expect(row).toHaveCount(0);
  await expect(page.getByTestId("admin-workspaces")).toContainText("Kayıt yok.");
});
