import { expect, test } from "@playwright/test";

test.use({ serviceWorkers: "block" });

for (const extension of ["js", "css"]) {
  test(`an interrupted ${extension} download keeps the menu usable and can be retried`, async ({ page }) => {
    await page.setViewportSize({ width: 568, height: 320 });
    const game = `**/assets/build/AppScreens-*.${extension}`;
    await page.route(game, (route) => route.abort());
    await page.goto("/");
    await page.getByRole("button", { name: "Quick Round" }).click();
    await expect(page.getByRole("heading", { name: /couldn’t load the game/ })).toBeVisible();
    const home = page.getByRole("button", { name: "Home", exact: true });
    await expect(home).toBeInViewport({ ratio: 1 });
    await home.click();
    await page.getByRole("button", { name: "Create/Edit Decks" }).click();
    await page.unroute(game);
    await page.getByRole("button", { name: "Reload Tilted" }).click();
    await page.getByRole("button", { name: "Quick Round" }).click();
    await expect(page.getByRole("main")).toBeFocused();
    await expect(page.getByRole("heading", { name: "Choose a Deck" })).toBeVisible();
  });
}

test("the menu responds during a slow game download and respects cancellation", async ({ page }) => {
  let release!: () => void;
  const pending = new Promise<void>((done) => { release = done; });
  await page.route("**/assets/build/AppScreens-*.js", async (route) => {
    await pending;
    await route.continue();
  });
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await page.getByRole("button", { name: "Quick Round" }).click();
  await expect(page.getByRole("status")).toHaveText("Loading the game…");
  await expect(page.getByRole("main")).toBeFocused();
  await page.getByRole("button", { name: "Back to menu" }).click();
  const gameReady = page.waitForResponse("**/assets/build/AppScreens-*.js");
  release();
  await gameReady;
  const team = page.getByRole("button", { name: "Team Game" });
  await expect(team).toBeVisible();
  await team.click();
  await expect(page.getByRole("heading", { name: "Team Game" })).toBeVisible();
});
