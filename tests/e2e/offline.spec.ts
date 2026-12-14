import { expect, test } from "@playwright/test";

test("a first install keeps the current screen and opens all decks offline", async ({ page, context }) => {
  await page.goto("/site.webmanifest");
  await page.evaluate(async () => {
    const cache = await caches.open("another-app");
    await cache.put("./notes", new Response("another app's notes"));
  });
  let navigations = 0;
  page.on("framenavigated", (frame) => {
    if (frame === page.mainFrame()) navigations++;
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Quick Round" }).click();
  await page.waitForFunction(() => navigator.serviceWorker.controller?.state === "activated");
  await expect(page.getByRole("heading", { name: "Choose a Deck" })).toBeVisible();
  expect(navigations).toBe(1);
  expect(await page.evaluate(async () =>
    (await (await caches.open("another-app")).match("./notes"))?.text(),
  )).toBe("another app's notes");

  await context.setOffline(true);
  await page.reload();
  await page.getByRole("button", { name: "Quick Round" }).click();
  await page.getByRole("button", { name: "4th Grade Math Review", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Round Setup" })).toBeVisible();
  await page.reload();
  await page.getByRole("button", { name: "Create/Edit Decks" }).click();
  await expect(page.getByRole("heading", { name: "Deck Workshop" })).toBeVisible();
});
