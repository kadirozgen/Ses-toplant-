import { expect, test } from "@playwright/test";
import { joinMeeting, newUserWithWorkspace } from "./helpers";

const decoded = async (loc: import("@playwright/test").Locator) => decodeURIComponent((await loc.getAttribute("href")) ?? "");

test("WhatsApp ile paylaş: sohbet, davet linki ve panelde misafir linki gönderilir", async ({ browser }) => {
  const host = await newUserWithWorkspace(browser, "Paylaşan", "Paylaş A.Ş.");
  const guestUrl = new URL(host.roomPath, "http://x").pathname;

  // Panel: misafir linkinin yanında WhatsApp
  const panelBtn = host.page.getByTestId("room-url-whatsapp").first();
  expect(await decoded(panelBtn)).toContain("https://wa.me/?text=");
  expect(await decoded(panelBtn)).toContain(guestUrl);

  // Toplantı içi sohbet: moderatör misafir linkini paylaşır
  await joinMeeting(host.page, host.roomPath);
  await host.page.getByRole("button", { name: "Sohbet" }).first().click();
  const chatBtn = host.page.getByTestId("chat-whatsapp");
  await expect(chatBtn).toBeVisible();
  await expect.poll(() => decoded(chatBtn)).toContain(guestUrl);
  await host.page.screenshot({ path: "e2e-screens/15-whatsapp-sohbet.png" });

  // Davet linki penceresinde de var
  await host.page.getByTestId("invite-toggle").click();
  await expect(host.page.getByTestId("meeting-invite-url-whatsapp")).toBeVisible();
  expect(await decoded(host.page.getByTestId("meeting-invite-url-whatsapp"))).toContain(guestUrl);

  // Misafir de sohbetten linki paylaşabilir
  const gCtx = await browser.newContext();
  const guest = await gCtx.newPage();
  await joinMeeting(guest, host.roomPath, "Misafir Can");
  await guest.getByRole("button", { name: "Sohbet" }).first().click();
  await expect.poll(() => decoded(guest.getByTestId("chat-whatsapp"))).toContain(guestUrl);
});
