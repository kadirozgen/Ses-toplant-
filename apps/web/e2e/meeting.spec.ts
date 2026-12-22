import { devices, expect, test } from "@playwright/test";
import { hostMenu, joinMeeting, modAction, newUserWithWorkspace } from "./helpers";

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
  await expect(guest.getByTestId("mic-toggle")).toContainText("Sesimi kapat");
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
  await host.page.getByRole("button", { name: /^Kişiler \(/ }).click();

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
  await modAction(host.page, "Misafir Ayşe", "mute");
  await expect(guest.getByTestId("mic-toggle")).toContainText("Sesimi aç");
  await expect(guestRow.getByTestId("muted")).toBeVisible();

  // Misafir moderasyon yapamaz (API reddeder)
  const res = await guest.request.post("/api/moderate", { data: { action: "remove", identity: "x" } });
  expect(res.status()).toBe(401);
  // Misafirin kendi toplantı jetonuyla da olmaz (moderatör değil)
  await expect(guest.getByTestId("host-menu")).toHaveCount(0);

  // Moderatör misafiri çıkarır
  host.page.once("dialog", (d) => d.accept());
  await modAction(host.page, "Misafir Ayşe", "remove");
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

test("moderatör toplantı içinden linki paylaşır ve yeniler; eski link çalışmaz, toplantı sürer", async ({ browser }) => {
  const host = await newUserWithWorkspace(browser, "Link Sahibi", "Link A.Ş.");
  await joinMeeting(host.page, host.roomPath);
  await host.page.getByTestId("invite-toggle").click();
  await expect(host.page.getByTestId("meeting-invite-url")).toContainText(host.roomPath);

  const guestCtx = await browser.newContext();
  const guest = await guestCtx.newPage();
  await joinMeeting(guest, host.roomPath, "Eski Linkli");
  await expect(host.page.getByTestId("participant-count")).toHaveText("2 kişi");

  host.page.once("dialog", (d) => d.accept());
  await host.page.getByTestId("meeting-invite-url-reset").click();
  await expect(host.page.getByTestId("meeting-invite-url")).not.toContainText(host.roomPath);
  const newUrl = (await host.page.getByTestId("meeting-invite-url").textContent())!.trim();
  const newPath = new URL(newUrl).pathname;

  // Eski link artık açılmıyor
  const old = await guest.request.post(`/api${host.roomPath.replace("/t/", "/rooms/")}/join`, { data: { name: "x" } });
  expect(old.status()).toBe(404);

  // Yeni linkle gelen, aynı süren toplantıya katılır
  const newCtx = await browser.newContext();
  const newcomer = await newCtx.newPage();
  await joinMeeting(newcomer, newPath, "Yeni Linkli");
  await expect(newcomer.getByTestId("participant-count")).toHaveText("3 kişi");
  await expect(guest.getByTestId("participant-count")).toHaveText("3 kişi");

  // Moderatör yenilemeden sonra da moderasyon yapabilir
  await host.page.keyboard.press("Escape");
  await modAction(host.page, "Yeni Linkli", "mute");
  await expect(newcomer.getByTestId("mic-toggle")).toContainText("Sesimi aç");

  // Misafir link yenileyemez
  const r = await guest.request.post(`/api${newPath.replace("/t/", "/rooms/")}/reset-link`);
  expect(r.status()).toBe(401);
});

test("moderatör linkiyle gelen hesapsız kişi moderatör olur; link yenilenince eski moderatör linki çalışmaz", async ({ browser }) => {
  const owner = await newUserWithWorkspace(browser, "Oda Sahibi", "Mod A.Ş.");
  const hostUrl = (await owner.page.getByTestId("room-host-url").first().textContent())!.trim();
  const hostPath = new URL(hostUrl).pathname;
  expect(hostPath).not.toBe(owner.roomPath);

  // Hesapsız moderatör
  const modCtx = await browser.newContext();
  const mod = await modCtx.newPage();
  await joinMeeting(mod, hostPath, "Hesapsız Moderatör");
  await expect(mod.getByText("· moderatör")).toBeVisible();

  // Misafir
  const gCtx = await browser.newContext();
  const guest = await gCtx.newPage();
  await joinMeeting(guest, owner.roomPath, "Misafir Kişi");
  await expect(guest.getByText("· moderatör")).toHaveCount(0);
  await expect(mod.getByTestId("participant-count")).toHaveText("2 kişi");

  // Hesapsız moderatör susturabilir
  await modAction(mod, "Misafir Kişi", "mute");
  await expect(guest.getByTestId("mic-toggle")).toContainText("Sesimi aç");

  // Moderatör toplantıda iki linki de görür
  await mod.getByTestId("invite-toggle").click();
  await expect(mod.getByTestId("meeting-invite-url")).toContainText(owner.roomPath);
  await expect(mod.getByTestId("meeting-host-url")).toContainText(hostPath);

  // Sahip panelden moderatör linkini yeniler: eski moderatör linki artık çalışmaz
  await owner.page.getByRole("button", { name: "Yenile" }).nth(1).click();
  await expect(owner.page.getByTestId("room-host-url").first()).not.toContainText(hostPath);
  const r = await guest.request.post(`/api${hostPath.replace("/t/", "/rooms/")}/join`, { data: { name: "x" } });
  expect(r.status()).toBe(404);
  // Misafir linki değişmedi
  await expect(owner.page.getByTestId("room-url").first()).toContainText(owner.roomPath);
});

test("moderatörün tam yetkisi: herkesi sessize al, söz verme, sohbet kapatma, kilit, moderatör yapma, herkes için bitirme", async ({ browser }) => {
  const host = await newUserWithWorkspace(browser, "Yetkili Kişi", "Yetki A.Ş.");
  await joinMeeting(host.page, host.roomPath);
  const gCtx = await browser.newContext();
  const guest = await gCtx.newPage();
  await joinMeeting(guest, host.roomPath, "Misafir Ali");
  await expect(host.page.getByTestId("participant-count")).toHaveText("2 kişi");
  await expect(guest.getByTestId("mic-toggle")).toContainText("Sesimi kapat");

  // Herkesin sesini kapat
  await hostMenu(host.page, "mute-all");
  await expect(guest.getByTestId("mic-toggle")).toContainText("Sesimi aç");

  // Sadece söz verilen konuşsun: misafir mikrofonu açamaz
  await hostMenu(host.page, "setting-audioLock");
  await expect(guest.getByTestId("mic-toggle")).toContainText("Söz bekleyin");
  await guest.getByTestId("hand-toggle").click();
  await expect(host.page.locator('[data-testid="participant-row"][data-name="Misafir Ali"] [data-testid="hand-raised"]')).toBeVisible();
  await host.page.screenshot({ path: "e2e-screens/4-moderator-soz-isteyen.png" });
  await modAction(host.page, "Misafir Ali", "allow-speak");
  await expect(guest.getByTestId("mic-toggle")).toContainText("Sesimi aç");
  await guest.getByTestId("mic-toggle").click();
  await expect(guest.getByTestId("mic-toggle")).toContainText("Sesimi kapat");

  // Misafir yazışmayı kapat
  await hostMenu(host.page, "setting-guestChat");
  await guest.getByTestId("chat-toggle").click();
  await expect(guest.getByTestId("chat-disabled")).toBeVisible();

  // Kapıyı kilitle: yeni misafir giremez, moderatör linki girebilir
  await hostMenu(host.page, "setting-locked");
  await expect(host.page.getByLabel("Kilitli")).toBeVisible();
  const r = await guest.request.post(`/api${host.roomPath.replace("/t/", "/rooms/")}/join`, { data: { name: "Geç Kalan" } });
  expect(r.status()).toBe(403);
  expect((await r.json()).code).toBe("locked");

  // Misafiri moderatör yap
  await modAction(host.page, "Misafir Ali", "promote");
  await expect(guest.getByText("· moderatör")).toBeVisible();
  await expect(guest.getByTestId("host-menu")).toBeVisible();
  await guest.screenshot({ path: "e2e-screens/5-moderator-yapildi.png" });

  // Toplantıyı herkes için bitir
  host.page.once("dialog", (d) => d.accept());
  await host.page.getByTestId("host-menu").click();
  await host.page.getByTestId("end-for-all").click();
  await expect(guest.getByTestId("left-message")).toHaveText("Toplantı sona erdi.");
  await expect(host.page.getByTestId("left-message")).toHaveText("Toplantı sona erdi.");
});

test("kamera: misafir açar, moderatör görür ve kapatır; misafir kamerası yasaklanabilir", async ({ browser }) => {
  const host = await newUserWithWorkspace(browser, "Kamera Sahibi", "Kamera A.Ş.");
  await joinMeeting(host.page, host.roomPath);
  const gCtx = await browser.newContext();
  const guest = await gCtx.newPage();
  await joinMeeting(guest, host.roomPath, "Kameralı Misafir");

  await guest.getByTestId("camera-toggle").click();
  await expect(guest.getByTestId("camera-toggle")).toContainText("Kamerayı kapat");
  const tile = host.page.getByTestId("camera-video");
  await expect(tile).toBeVisible();
  await expect.poll(() => tile.evaluate((v: HTMLVideoElement) => v.videoWidth), { timeout: 20_000 }).toBeGreaterThan(0);
  await host.page.screenshot({ path: "e2e-screens/10-kamera.png" });

  // Moderatör kamerayı kapatır
  await modAction(host.page, "Kameralı Misafir", "camera-off");
  await expect(guest.getByTestId("camera-toggle")).toContainText("Kamerayı aç");
  await expect(guest.getByText("Moderatör kameranızı kapattı")).toBeVisible();

  // Herkesin kamerasını kapat
  await guest.getByTestId("camera-toggle").click();
  await expect(guest.getByTestId("camera-toggle")).toContainText("Kamerayı kapat");
  await hostMenu(host.page, "camera-off-all");
  await expect(guest.getByTestId("camera-toggle")).toContainText("Kamerayı aç");

  // Misafir kamerası yasak: düğme kaybolur; moderatör yine açabilir
  await hostMenu(host.page, "setting-guestCamera");
  await expect(guest.getByTestId("camera-toggle")).toHaveCount(0);
  await expect(host.page.getByTestId("camera-toggle")).toBeVisible();
});

test("moderatör salona yazı ve PDF bırakır; misafir görür ve indirir, kendisi bırakamaz", async ({ browser }) => {
  const host = await newUserWithWorkspace(browser, "Belge Sahibi", "Belge A.Ş.");
  await joinMeeting(host.page, host.roomPath);
  const gCtx = await browser.newContext();
  const guest = await gCtx.newPage();
  await joinMeeting(guest, host.roomPath, "Belge Misafiri");

  await host.page.getByRole("button", { name: /^Belgeler/ }).click();
  await host.page.getByTestId("doc-write").click();
  await host.page.getByLabel("Başlık").fill("Gündem");
  await host.page.getByLabel("Yazı").fill("1. Satışlar\n2. Yeni ürün");
  await host.page.getByRole("button", { name: "Salona bırak" }).click();

  // Misafire bildirim gelir, "Aç" ile belgeler açılır
  const toast = guest.getByTestId("toast").filter({ hasText: "Moderatör bir belge bıraktı: Gündem" });
  await expect(toast).toBeVisible();
  await toast.getByRole("button", { name: "Aç" }).click();
  await expect(guest.getByTestId("doc-text")).toHaveText("1. Satışlar\n2. Yeni ürün");
  await expect(guest.getByTestId("doc-upload")).toHaveCount(0);

  // PDF bırak
  const pdf = Buffer.from("%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj 2 0 obj<</Type/Pages/Count 0/Kids[]>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF");
  await host.page.getByTestId("doc-file").setInputFiles({ name: "Fiyat listesi.pdf", mimeType: "application/pdf", buffer: pdf });
  await expect(guest.getByTestId("doc-item").filter({ hasText: "Fiyat listesi.pdf" })).toBeVisible();
  const dl = guest.waitForEvent("download");
  await guest.getByTestId("doc-item").filter({ hasText: "Fiyat listesi.pdf" }).getByTestId("doc-download").click();
  expect((await dl).suggestedFilename()).toBe("Fiyat listesi.pdf");
  await host.page.screenshot({ path: "e2e-screens/11-belgeler.png" });

  // Misafir belge bırakamaz
  const r = await guest.request.post("/api/room-docs", { multipart: { text: "x" } });
  expect(r.status()).toBe(401);
});
