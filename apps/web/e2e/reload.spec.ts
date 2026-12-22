import { expect, test } from "@playwright/test";
import { joinMeeting, newUserWithWorkspace, uid } from "./helpers";

test("toplantıda sayfa yenilenince aynı toplantıda kalınır; çıkınca kalınmaz", async ({ browser }) => {
  const host = await newUserWithWorkspace(browser, "Yenile Sahibi", `Yenile ${uid()}`);
  await joinMeeting(host.page, host.roomPath);
  const guest = await (await browser.newContext({ permissions: ["microphone"] })).newPage();
  await joinMeeting(guest, host.roomPath, "Yenileyen Misafir");

  for (const p of [guest, host.page]) {
    await p.reload();
    await expect(p.getByTestId("room-title")).toBeVisible();
    await expect(p.getByTestId("participant-count")).toHaveText("2 kişi");
  }

  // Bilerek çıkan, yenileyince toplantıya sokulmaz
  await guest.getByTestId("leave").click();
  await expect(guest.getByTestId("left-message")).toBeVisible();
  await guest.reload();
  await expect(guest.getByRole("button", { name: "Katıl" })).toBeVisible();
  await expect(guest.getByTestId("room-title")).toHaveCount(0);
});
