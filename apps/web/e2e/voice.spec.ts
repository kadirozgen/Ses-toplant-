import { expect, test } from "@playwright/test";
import { hostMenu, joinMeeting, newUserWithWorkspace, register, uid } from "./helpers";

// Sunucu ADMIN_EMAILS=yonetici2@example.com,... ile çalıştırılmalı
const ADMIN = "yonetici2@example.com";

test("sesli sohbet: dinleyici konuşamaz, söz ister, moderatör tek dokunuşla söz verir ve geri alır", async ({ browser }) => {
  const host = await newUserWithWorkspace(browser, "Ses Sahibi", `Dernek ${uid()}`);
  const admin = await (await browser.newContext()).newPage();
  await register(admin, "Site Yonetici Iki", "/panel", ADMIN);
  await admin.goto(`/yonetim?ara=${encodeURIComponent(host.email)}`);
  admin.on("dialog", (d) => d.accept());
  await admin.getByTestId("admin-workspaces").getByRole("button", { name: "Sesli Sohbet", exact: true }).click();
  await expect(admin.getByTestId("admin-workspaces").locator('[aria-current="true"]')).toHaveText("Sesli Sohbet");

  await host.page.reload();
  await expect(host.page.getByLabel("Kayıt kendiliğinden başlasın")).not.toBeChecked();

  await joinMeeting(host.page, host.roomPath);
  const guest = await (await browser.newContext({ permissions: ["microphone"] })).newPage();
  await joinMeeting(guest, host.roomPath, "Dinleyen");
  await expect(guest.getByTestId("mic-toggle")).toContainText("Dinliyorsunuz");
  await expect(guest.getByTestId("camera-toggle")).toHaveCount(0);
  await expect(guest.getByTestId("screen-toggle")).toHaveCount(0);
  await expect(host.page.getByTestId("camera-toggle")).toHaveCount(0);
  await expect(host.page.getByTestId("screen-toggle")).toHaveCount(0);

  await guest.getByTestId("hand-toggle").click();
  await host.page.getByTestId("quick-speak").click();
  await expect(guest.getByTestId("mic-toggle")).not.toContainText("Dinliyorsunuz");
  await host.page.getByTestId("quick-revoke").click();
  await expect(guest.getByTestId("mic-toggle")).toContainText("Dinliyorsunuz");

  // Kayıt yalnız moderatör isterse başlar
  await expect(host.page.getByTestId("recording-badge")).toHaveCount(0);
  await hostMenu(host.page, "record-start");
  await expect(guest.getByTestId("recording-badge")).toBeVisible({ timeout: 60_000 });
  await hostMenu(host.page, "record-stop");
});
