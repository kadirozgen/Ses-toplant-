import { expect, test, type Page } from "@playwright/test";
import { joinMeeting, newUserWithWorkspace, uid } from "./helpers";

async function insideScreen(page: Page) {
  const box = (await page.getByRole("menu").boundingBox())!;
  const vp = page.viewportSize()!;
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.y).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(vp.width);
  expect(box.y + box.height).toBeLessThanOrEqual(vp.height);
  // Sayfa yana kaymaz
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(vp.width);
}

test("telefonda Yönetim ve kişi menüsü ekrandan taşmaz", async ({ browser }) => {
  const host = await newUserWithWorkspace(browser, "Telefon Sahibi", `Tel ${uid()}`);
  await joinMeeting(host.page, host.roomPath);
  const guest = await (await browser.newContext({ permissions: ["microphone"] })).newPage();
  await joinMeeting(guest, host.roomPath, "Uzun Isimli Bir Misafir Katilimci");
  for (const [width, height] of [[320, 568], [360, 740], [390, 844]]) {
    await host.page.setViewportSize({ width, height });
    // Alt çubuğun ve üst satırın bütün düğmeleri ekranda
    for (const id of ["mic-toggle", "camera-toggle", "hand-toggle", "chat-toggle", "leave", "host-menu"]) {
      await expect(host.page.getByTestId(id)).toBeInViewport({ ratio: 1 });
    }
    await host.page.screenshot({ path: `e2e-screens/20-toplanti-${width}.png` });
    await host.page.getByTestId("host-menu").click();
    await insideScreen(host.page);
    await host.page.screenshot({ path: `e2e-screens/19-yonetim-${width}.png` });
    // En alttaki düğmeye kaydırarak ulaşılır
    await host.page.getByTestId("end-for-all").scrollIntoViewIfNeeded();
    await expect(host.page.getByTestId("end-for-all")).toBeInViewport();
    await host.page.keyboard.press("Escape");
    // Geniş ekranda açılan sayfada liste zaten açık olabilir
    if (!(await host.page.getByTestId("participant-menu").first().isVisible())) await host.page.getByTitle("Katılımcılar").click();
    await host.page.getByTestId("participant-menu").first().click();
    await insideScreen(host.page);
    await host.page.keyboard.press("Escape");
    await host.page.getByRole("button", { name: "Paneli kapat" }).click();
  }
});
