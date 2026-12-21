import { expect, test } from "@playwright/test";
import { hostMenu, joinMeeting, newUserWithWorkspace } from "./helpers";

async function knock(page: import("@playwright/test").Page, path: string, name: string) {
  await page.goto(path);
  await page.getByLabel("Adınız").fill(name);
  await page.getByRole("button", { name: "Katıl" }).click();
  await expect(page.getByTestId("lobby-waiting")).toBeVisible();
}

test("bekleme odası: misafir bekler, moderatör kabul eder ya da reddeder; kabul edilen bir daha beklemez", async ({ browser }) => {
  const host = await newUserWithWorkspace(browser, "Kapi Sahibi", "Kapı A.Ş.", { lobby: true });
  await joinMeeting(host.page, host.roomPath);

  // Misafir kapıda bekler, moderatör kabul eder
  const gCtx = await browser.newContext();
  const guest = await gCtx.newPage();
  await knock(guest, host.roomPath, "Kapıdaki Ayşe");
  const card = host.page.locator('[data-testid="lobby-request"][data-name="Kapıdaki Ayşe"]');
  await expect(card).toBeVisible();
  await host.page.screenshot({ path: "e2e-screens/8-bekleme-odasi-moderator.png" });
  await card.getByTestId("lobby-admit").click();
  await expect(guest.getByTestId("room-title")).toBeVisible();
  await expect(host.page.getByTestId("participant-count")).toHaveText("2 kişi");

  // Ayrılıp tekrar gelince beklemeden girer (aynı tarayıcı)
  await guest.getByTestId("leave").click();
  await guest.getByRole("button", { name: "Tekrar katıl" }).click();
  await guest.getByRole("button", { name: "Katıl" }).click();
  await expect(guest.getByTestId("room-title")).toBeVisible();
  await expect(host.page.locator('[data-testid="lobby-request"]')).toHaveCount(0);

  // Başka bir misafir reddedilir
  const bCtx = await browser.newContext();
  const bad = await bCtx.newPage();
  await knock(bad, host.roomPath, "İstenmeyen Kişi");
  await host.page.locator('[data-testid="lobby-request"][data-name="İstenmeyen Kişi"]').getByTestId("lobby-deny").click();
  await expect(bad.getByText("Moderatör giriş isteğinizi kabul etmedi.")).toBeVisible();

  // Bekleme odası kapatılınca bekleyen içeri alınır
  const cCtx = await browser.newContext();
  const late = await cCtx.newPage();
  await knock(late, host.roomPath, "Geç Gelen");
  await hostMenu(host.page, "setting-lobby");
  await expect(late.getByTestId("room-title")).toBeVisible();
  await expect(host.page.getByTestId("participant-count")).toHaveText("3 kişi");

  // Misafir bekleme odasını yönetemez
  const r = await late.request.post("/api/lobby", { data: { action: "set", lobby: false } });
  expect(r.status()).toBe(401);
});
