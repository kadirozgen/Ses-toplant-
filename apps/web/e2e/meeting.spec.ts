import { devices, expect, test } from "@playwright/test";
import { joinMeeting, newUserWithWorkspace } from "./helpers";

test("moderatör ve misafir: ses, sohbet, el kaldırma, ekran paylaşımı, sessize alma, çıkarma", async ({ browser }) => {
  const host = await newUserWithWorkspace(browser);
  await host.page.getByRole("link", { name: "Başlat" }).first().click();
  await expect(host.page.getByLabel("Adınız")).toHaveValue("Kadir Test");
  await host.page.getByRole("button", { name: "Katıl" }).click();
  await expect(host.page.getByTestId("participant-count")).toHaveText("1 kişi");
  await expect(host.page.getByTestId("countdown")).toContainText("kaldı");

  // Misafir: hesap yok, sadece link
  const guestCtx = await browser.newContext();
  const guest = await guestCtx.newPage();
  await joinMeeting(guest, host.roomPath, "Misafir Ayşe");
  await expect(guest.getByTestId("participant-count")).toHaveText("2 kişi");
  await expect(host.page.getByTestId("participant-count")).toHaveText("2 kişi");
  await expect(host.page.locator('[data-testid="participant-row"][data-name="Misafir Ayşe"]')).toContainText("Misafir");

  // Mikrofon yayınlanıyor mu? Misafirin mikrofonu açık görünmeli
  await expect(guest.getByTestId("mic-toggle")).toContainText("Sessize al");
  await expect(host.page.locator('[data-testid="participant-row"][data-name="Misafir Ayşe"] [data-testid="muted"]')).toHaveCount(0);
  // Ses gerçekten karşı tarafa ulaşıyor mu? Her iki tarafta da çalan bir <audio> olmalı
  for (const p of [host.page, guest]) {
    await expect
      .poll(() => p.locator("audio").evaluateAll((els) => els.filter((a) => !(a as HTMLAudioElement).paused && (a as HTMLAudioElement).srcObject).length))
      .toBeGreaterThan(0);
  }
  await host.page.screenshot({ path: "e2e-screens/1-toplanti-moderator.png" });

  // Sohbet
  await guest.getByTestId("chat-toggle").click();
  await guest.getByLabel("Mesaj").fill("Merhaba, sesim geliyor mu?");
  await guest.getByRole("button", { name: "Gönder" }).click();
  await expect(host.page.getByTestId("unread")).toHaveText("1");
  await host.page.getByTestId("chat-toggle").click();
  await expect(host.page.getByTestId("chat-message")).toHaveText("Merhaba, sesim geliyor mu?");
  await host.page.getByRole("button", { name: /Katılımcılar/ }).click();

  // El kaldırma
  await guest.getByTestId("hand-toggle").click();
  await expect(host.page.locator('[data-testid="participant-row"][data-name="Misafir Ayşe"] [data-testid="hand-raised"]')).toBeVisible();

  // Ekran paylaşımı (masaüstü moderatör paylaşır, misafir izler)
  await host.page.getByTestId("screen-toggle").click();
  await expect(host.page.getByTestId("screen-toggle")).toContainText("Paylaşımı durdur");
  await expect(guest.getByTestId("screen-share-label")).toHaveText("Kadir Test ekranını paylaşıyor");
  await expect(guest.getByTestId("screen-share-video")).toBeVisible();
  // Video gerçekten akıyor mu?
  await expect
    .poll(async () => guest.getByTestId("screen-share-video").evaluate((v: HTMLVideoElement) => v.videoWidth), { timeout: 20_000 })
    .toBeGreaterThan(0);
  // Başka biri paylaşırken misafir paylaşamaz
  await expect(guest.getByTestId("screen-toggle")).toBeDisabled();
  await guest.screenshot({ path: "e2e-screens/2-misafir-ekran-izliyor.png" });
  await host.page.getByTestId("screen-toggle").click();
  await expect(guest.getByTestId("screen-share-label")).toHaveCount(0);

  // Moderatör misafiri sessize alır
  const guestRow = host.page.locator('[data-testid="participant-row"][data-name="Misafir Ayşe"]');
  await guestRow.getByRole("button", { name: "Sustur" }).click();
  await expect(guest.getByTestId("mic-toggle")).toContainText("Sesi aç");
  await expect(guestRow.getByTestId("muted")).toBeVisible();

  // Misafir moderasyon yapamaz (API reddeder)
  const res = await guest.request.post(`/api${host.roomPath.replace("/t/", "/rooms/")}/moderate`, {
    data: { action: "remove", identity: "x" },
  });
  expect(res.status()).toBe(401);

  // Moderatör misafiri çıkarır
  await guestRow.getByRole("button", { name: "Çıkar" }).click();
  await expect(guest.getByTestId("left-message")).toHaveText("Moderatör sizi toplantıdan çıkardı.");
  await expect(host.page.getByTestId("participant-count")).toHaveText("1 kişi");

  // Moderatör ayrılır
  await host.page.getByTestId("leave").click();
  await expect(host.page.getByTestId("left-message")).toHaveText("Toplantıdan ayrıldınız.");
});

test("geçersiz ya da olmayan oda", async ({ page, request }) => {
  const r1 = await request.post("/api/rooms/aaa-bbbb-ccc/join", { data: { name: "x" } });
  expect(r1.status()).toBe(404);
  const r2 = await request.post("/api/rooms/bozuk/join", { data: { name: "x" } });
  expect(r2.status()).toBe(404);
  await page.goto("/");
  await page.getByLabel("Toplantı kodu ya da linki").fill("merhaba");
  await page.getByRole("button", { name: "Katıl" }).click();
  await expect(page.getByText("Geçerli bir link ya da kod girin")).toBeVisible();
});

test("telefon tarayıcısından katılım: ses var, ekran paylaşımı düğmesi yok, paylaşılan ekranı izler", async ({ browser }) => {
  const host = await newUserWithWorkspace(browser, "Masaüstü Kişi", "Mobil A.Ş.");
  await joinMeeting(host.page, host.roomPath);
  await host.page.getByTestId("screen-toggle").click();

  const phoneCtx = await browser.newContext({ ...devices["Pixel 7"] });
  const phone = await phoneCtx.newPage();
  await joinMeeting(phone, host.roomPath, "Telefondan Mehmet");
  await expect(phone.getByTestId("participant-count")).toHaveText("2 kişi");
  await expect(phone.getByTestId("mic-toggle")).toBeVisible();
  await expect(phone.getByTestId("screen-toggle")).toHaveCount(0);
  await expect(phone.getByTestId("screen-share-video")).toBeVisible();
  await phone.screenshot({ path: "e2e-screens/3-telefon-tarayici.png" });
  await phoneCtx.close();
  await host.ctx.close();
});
