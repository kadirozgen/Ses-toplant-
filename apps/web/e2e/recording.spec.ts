import { expect, test } from "@playwright/test";
import { hostMenu, joinMeeting, newUserWithWorkspace } from "./helpers";

test.setTimeout(240_000);

test("moderatör kaydı başlatır ve durdurur; kayıt panelde izlenir ve iner; misafir başlatamaz", async ({ browser }) => {
  const host = await newUserWithWorkspace(browser, "Kayit Sahibi", "Kayıt A.Ş.");
  const panelUrl = host.page.url();
  await joinMeeting(host.page, host.roomPath);
  const gCtx = await browser.newContext();
  const guest = await gCtx.newPage();
  await joinMeeting(guest, host.roomPath, "Misafir Kayıt");

  // Misafir kayıt başlatamaz
  const denied = await guest.request.post("/api/recording", { data: { action: "start" } });
  expect(denied.status()).toBe(401);
  await expect(guest.getByTestId("host-menu")).toHaveCount(0);

  await hostMenu(host.page, "record-start");
  await expect(guest.getByTestId("recording-badge")).toBeVisible({ timeout: 60_000 });
  await expect(host.page.getByTestId("recording-badge")).toBeVisible();
  await expect(guest.getByText("Bu toplantı kaydediliyor")).toBeVisible();
  await host.page.screenshot({ path: "e2e-screens/6-kayit-suruyor.png" });
  await host.page.waitForTimeout(8_000);
  await hostMenu(host.page, "record-stop");
  await expect(guest.getByTestId("recording-badge")).toHaveCount(0, { timeout: 60_000 });

  // Panelde kayıt hazır olur
  const panel = await host.ctx.newPage();
  await expect
    .poll(
      async () => {
        await panel.goto(panelUrl);
        return panel.getByTestId("recording-item").first().getAttribute("data-status");
      },
      { timeout: 90_000, intervals: [3000] },
    )
    .toBe("complete");
  const href = await panel.getByTestId("recording-download").first().getAttribute("href");
  const file = await panel.request.get(href!);
  expect(file.status()).toBe(200);
  expect(file.headers()["content-type"]).toBe("video/mp4");
  expect((await file.body()).length).toBeGreaterThan(10_000);
  // Hesapsız biri indiremez
  expect((await guest.request.get(href!)).status()).toBe(401);
  await panel.screenshot({ path: "e2e-screens/7-panel-kayitlar.png", fullPage: true });

  // Paylaşım linki hesapsız açılır; yanlış anahtarla açılmaz
  const wa = await panel.getByTestId("recording-share").first().getAttribute("href");
  const shareUrl = new URL(decodeURIComponent(wa!).match(/https?:\/\/\S+\/izle\/\S+/)![0]);
  const visitor = await (await browser.newContext()).newPage();
  await visitor.goto(shareUrl.pathname + shareUrl.search);
  await expect(visitor.getByTestId("shared-video")).toBeVisible();
  const sharedFile = await visitor.request.get((await visitor.getByTestId("shared-download").getAttribute("href"))!);
  expect(sharedFile.status()).toBe(200);
  expect((await visitor.request.get(`${href}&k=yanlis`)).status()).toBe(401);
});

test("planlı toplantı: saati gelince biri girdiğinde kayıt kendiliğinden başlar", async ({ browser }) => {
  const host = await newUserWithWorkspace(browser, "Plan Sahibi", "Plan A.Ş.");
  const panelUrl = host.page.url();
  // Türkiye saatiyle "şimdi"
  const now = new Date(Date.now() + 3 * 3600_000).toISOString().slice(0, 16);
  await host.page.getByLabel("Toplantının adı").fill("Pazartesi toplantısı");
  await host.page.getByLabel("Tarih ve saat").fill(now);
  await host.page.getByRole("button", { name: "Toplantıyı planla" }).click();
  await expect(host.page.getByTestId("scheduled-item")).toContainText("Pazartesi toplantısı");
  await expect(host.page.getByTestId("scheduled-item")).toContainText("Kayıt saatinde başlayacak");

  await joinMeeting(host.page, host.roomPath);
  await expect(host.page.getByTestId("recording-badge")).toBeVisible({ timeout: 60_000 });
  await host.page.waitForTimeout(5_000);
  host.page.once("dialog", (d) => d.accept());
  await host.page.getByTestId("host-menu").click();
  await host.page.getByTestId("end-for-all").click();
  await expect(host.page.getByTestId("left-message")).toBeVisible();

  await host.page.goto(panelUrl);
  await expect(host.page.getByTestId("scheduled-item")).toContainText("Kayıt başlatıldı");
  await expect
    .poll(
      async () => {
        await host.page.goto(panelUrl);
        return host.page.getByTestId("recording-item").first().getAttribute("data-status");
      },
      { timeout: 90_000, intervals: [3000] },
    )
    .toBe("complete");
  await expect(host.page.getByTestId("recording-item").first()).toContainText("Planlı kayıt");
});

test("planlı toplantı daveti: takvime ekle, .ics dosyası 15 dakika önce hatırlatır", async ({ browser }) => {
  const host = await newUserWithWorkspace(browser, "Takvim Sahibi", "Takvim A.Ş.");
  // Yarın 10:00 (Türkiye saati)
  const t = new Date(Date.now() + 3 * 3600_000 + 24 * 3600_000);
  const local = `${t.toISOString().slice(0, 10)}T10:00`;
  await host.page.getByLabel("Toplantının adı").fill("Bayi toplantısı");
  await host.page.getByLabel("Tarih ve saat").fill(local);
  await host.page.getByRole("button", { name: "Toplantıyı planla" }).click();
  await host.page.getByTestId("invite-link").click();
  await host.page.waitForURL("**/davetiye/**");

  // Hesapsız kişi davetiyeyi açar
  const gCtx = await browser.newContext();
  const g = await gCtx.newPage();
  await g.goto(host.page.url());
  await expect(g.getByTestId("invite-title")).toHaveText("Bayi toplantısı");
  await expect(g.getByTestId("invite-when")).toContainText("10:00");
  await expect(g.getByTestId("countdown-to-start")).toContainText("Başlamasına");
  const google = await g.getByTestId("add-google").getAttribute("href");
  expect(google).toContain("calendar.google.com");
  expect(google).toContain("T070000Z"); // 10:00 Türkiye = 07:00 UTC
  const ics = await g.request.get((await g.getByTestId("add-ics").getAttribute("href"))!);
  expect(ics.headers()["content-type"]).toContain("text/calendar");
  const body = await ics.text();
  expect(body).toContain("SUMMARY:Bayi toplantısı");
  expect(body).toContain("TRIGGER:-PT15M");
  expect(body).toContain(host.roomPath);
  await g.screenshot({ path: "e2e-screens/9-davetiye.png" });
});
