import { devices, expect, test } from "@playwright/test";

test("uygulama olarak yüklenebilir: manifest, simgeler; iPhone'da Ana Ekrana Ekle adımları", async ({ browser, request }) => {
  const m = await (await request.get("/manifest.webmanifest")).json();
  expect(m.name).toBe("Online Sohbet Toplantı");
  expect(m.display).toBe("standalone");
  for (const i of m.icons) expect((await request.get(i.src)).status()).toBe(200);
  expect((await request.get("/sw.js")).status()).toBe(200);

  const ctx = await browser.newContext({ ...devices["iPhone 15"] });
  const page = await ctx.newPage();
  await page.goto("/");
  await expect(page.getByTestId("install-bar")).toBeVisible();
  await page.getByTestId("install-button").click();
  await expect(page.getByTestId("ios-steps")).toContainText("Ana Ekrana Ekle");
  await page.screenshot({ path: "e2e-screens/12-iphone-yukle.png" });
  await page.getByRole("button", { name: "Tamam" }).click();
  await page.reload();
  await expect(page.getByTestId("install-bar")).toHaveCount(0);
  await ctx.close();
});
