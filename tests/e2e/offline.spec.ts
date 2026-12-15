import { expect, test } from "@playwright/test";
import { preview } from "vite";

test("a first install keeps the current screen and opens all decks offline", async ({ page, context }) => {
  const server = await preview({
    configFile: false,
    preview: { host: "127.0.0.1", port: 0, strictPort: true },
    logLevel: "silent",
  });
  try {
    const origin = server.resolvedUrls!.local[0];
    const neighbor = await context.newPage();
    await neighbor.goto(new URL("favicon.svg", origin).href);
    await neighbor.evaluate(async () => {
      const cache = await caches.open("another-app");
      await cache.put("./notes", new Response("another app's notes"));
    });
    let navigations = 0;
    page.on("framenavigated", (frame) => {
      if (frame === page.mainFrame()) navigations++;
    });
    await page.goto(origin);
    await page.getByRole("button", { name: "Quick Round" }).click();
    await page.waitForFunction(() => navigator.serviceWorker.controller?.state === "activated");
    await expect(page.getByRole("heading", { name: "Choose a Deck" })).toBeVisible();
    expect(navigations).toBe(1);
    expect(await neighbor.evaluate(async () =>
      (await (await caches.open("another-app")).match("./notes"))?.text(),
    )).toBe("another app's notes");
    await neighbor.close();
  } finally {
    await server.close();
  }

  await page.reload();
  await page.getByRole("button", { name: "About Tilted" }).click();
  await expect(page.getByText("Ready to play offline")).toBeVisible();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Quick Round" }).click();
  await page.getByRole("button", { name: "4th Grade Math Review", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Round Setup" })).toBeVisible();
  await page.reload();
  await page.getByRole("button", { name: "Create/Edit Decks" }).click();
  await expect(page.getByRole("heading", { name: "Deck Workshop" })).toBeVisible();
});

test("applying an update reloads only the requesting tab and preserves another tab’s round", async ({ page, context }) => {
  await context.addInitScript(() => Object.defineProperty(navigator, "onLine", { value: true }));
  await page.goto("/");
  await page.waitForFunction(() => navigator.serviceWorker.controller?.state === "activated");
  await expect(page.getByRole("button", { name: "Reload update" })).toHaveCount(0);
  const playing = await context.newPage();
  await playing.setViewportSize({ width: 844, height: 390 });
  await playing.goto("/");
  const click = (name: string) => playing.getByRole("button", { name, exact: true }).click();
  await click("Quick Round");
  await click("4th Grade Math Review");
  await click("Tilt Off");
  await click("Start Round");
  await click("Pause");
  await expect(playing.getByRole("button", { name: "Resume" })).toBeVisible();
  await page.evaluate(async () => {
    await navigator.serviceWorker.register("./sw.js?qa=next");
  });
  const update = page.getByRole("button", { name: "Reload update" });
  await expect(update).toBeVisible();
  await expect(playing.getByRole("button", { name: "Reload update" })).toHaveCount(0);
  const refreshed = page.waitForEvent("framenavigated", (frame) => frame === page.mainFrame());
  await update.click();
  await refreshed;
  await expect(page.getByRole("button", { name: "Quick Round" })).toBeVisible();
  await playing.waitForFunction(() => navigator.serviceWorker.controller?.scriptURL.endsWith("?qa=next"));
  await click("Resume");
  await expect(playing.getByRole("button", { name: "Correct", exact: true })).toBeVisible();
  await click("Pause");
  await click("Quit Round");
  await expect(playing.getByRole("button", { name: "Reload update" })).toHaveCount(0);
  await click("Change Deck");
  await click("Home");
  await expect(playing.getByRole("button", { name: "Reload update" })).toBeVisible();
});

test("a browser that denies service worker access can still play online", async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, "serviceWorker", {
    get: () => { throw new DOMException("Access denied", "SecurityError"); },
  }));
  await page.goto("/");
  await page.getByRole("button", { name: "About Tilted" }).click();
  await expect(page.getByText("Ready to play offline")).toHaveCount(0);
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Quick Round" }).click();
  await page.getByRole("button", { name: "4th Grade Math Review", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Round Setup" })).toBeVisible();
});
