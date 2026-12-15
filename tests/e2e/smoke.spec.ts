import { expect, test, type Page } from "@playwright/test";

const customDeck = {
  id: "e2e-one-card",
  name: "E2E One Card",
  builtIn: false,
  cards: [{ id: "e2e-card", prompt: "E2E prompt" }],
};

function encodeShareText(text: string): string {
  return Buffer.from(text, "utf8")
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

async function seedCustomDeck(page: Page) {
  await page.addInitScript((deck) => {
    window.localStorage.setItem("tilted.customDecks.v1", JSON.stringify([deck]));
  }, customDeck);
}

async function gotoApp(page: Page, path = "/") {
  await page.goto(path);
  await expect(page.getByRole("button", { name: "Quick Round" })).toBeVisible();
}

test("all menu controls fit on a small phone in either orientation", async ({ page }) => {
  await gotoApp(page);
  await page.evaluate(() => document.fonts.ready);
  for (const [width, height] of [[320, 568], [568, 320]]) {
    await page.setViewportSize({ width, height });
    await expect.poll(() => page.getByRole("button").evaluateAll((buttons) =>
      buttons.every((button) => {
        const rect = button.getBoundingClientRect();
        return rect.width >= 44 && rect.height >= 44 && rect.top >= 0 && rect.left >= 0
          && rect.right <= innerWidth && rect.bottom <= innerHeight;
      }),
    )).toBe(true);
    await expect(page.getByRole("button", { name: "Round History" })).toBeInViewport({ ratio: 1 });
  }
});

test("forced colors leave the title legible without a matching stroke or shadow", async ({ page }) => {
  await page.emulateMedia({ forcedColors: "active" });
  await gotoApp(page);
  const title = page.getByRole("heading", { name: "Tilted", exact: true });
  await expect(title).toBeVisible();
  await expect(title).toHaveCSS("-webkit-text-stroke-width", "0px");
  await expect(title).toHaveCSS("filter", "none");
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.getByRole("main")).toHaveCSS("background-image", "none");
});

test("rotating the deck picker keeps the selected category in view", async ({ page }) => {
  await page.setViewportSize({ width: 932, height: 430 });
  await gotoApp(page);
  await page.getByRole("button", { name: "Quick Round" }).click();
  const category = page.getByRole("navigation", { name: "Deck Categories" })
    .getByRole("button", { name: "Theme Parks" });
  await category.click();
  await expect(category).toHaveAttribute("aria-pressed", "true");
  await page.setViewportSize({ width: 320, height: 568 });
  await expect(category).toBeInViewport({ ratio: 0.99 });
});

test("Quick Round smoke reaches Round Complete with Tilt Off and Correct", async ({ page }) => {
  await seedCustomDeck(page);
  await page.setViewportSize({ width: 844, height: 390 });
  await gotoApp(page);

  await page.getByRole("button", { name: "Quick Round" }).click();
  await page.getByRole("button", { name: "E2E One Card", exact: true }).click();
  await page.getByRole("button", { name: "Tilt Off" }).click();
  await page.getByRole("button", { name: "120s" }).click();
  await page.getByRole("button", { name: "Start Round" }).click();

  await expect(page.getByRole("button", { name: "Correct" })).toBeVisible({ timeout: 6_000 });
  await page.setViewportSize({ width: 320, height: 568 });
  const header = page.locator("main header");
  await expect.poll(() => header.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
  await page.getByRole("button", { name: "Correct" }).click();

  await expect(page.getByRole("heading", { name: "Round Complete!" })).toBeVisible();
});

test("Team Game smoke shows the first phone-holder turn after Choose a Deck", async ({ page }) => {
  await gotoApp(page);

  await page.getByRole("button", { name: "Team Game" }).click();
  await page.getByRole("button", { name: "Choose a Deck" }).click();
  await page.getByRole("button", { name: "4th Grade Math Review", exact: true }).click();

  await expect(page.getByRole("heading", { name: "Team 1's turn" })).toBeVisible();
  await expect(page.getByText(/Hand the phone to/)).toContainText("Team 1");
});

test("custom deck smoke creates a New Deck and uses Add Card", async ({ page }) => {
  await gotoApp(page);

  await page.getByRole("button", { name: "Create/Edit Decks" }).click();
  await page.getByRole("button", { name: "New" }).click();

  await expect(page.locator('input[value="New Deck"]')).toBeVisible();
  await page.getByRole("button", { name: "Add Card" }).click();
  await expect(page.locator('input[value="New card"]')).toBeVisible();
});

test("shared deck smoke imports a valid #deck= link and shows invalid shared deck errors", async ({ page }) => {
  const sharedDeckJson = JSON.stringify({
    id: "shared-e2e",
    name: "Shared E2E",
    cards: [{ id: "shared-e2e-card", prompt: "Shared clue" }],
  });

  await gotoApp(page, `/#deck=${encodeShareText(sharedDeckJson)}`);
  await expect(page.getByLabel("Shared deck import")).toContainText("Shared E2E Imported");
  await page.getByRole("button", { name: "Import Shared Deck" }).click();
  await expect(page.getByRole("heading", { name: "Deck Workshop" })).toBeVisible();
  await expect(page.getByRole("button", { name: /Shared E2E Imported/ })).toBeVisible();

  await page.goto("/#deck=%");
  await page.reload();
  await expect(page.getByRole("alert")).toContainText("That shared deck link could not be read.");
});

test("revealing a long hint brings its first line into view and keeps the card keyboard scrollable", async ({ page }) => {
  await page.setViewportSize({ width: 568, height: 320 });
  const deck = {
    ...customDeck,
    cards: [{
      id: "storm",
      prompt: "A large weather system over the ocean whose heavy rain and high winds can damage homes and change the shape of the shore.",
      clue: "It has a calm eye. Look for circular cloud patterns on a satellite map. These storms gain strength over warm seas.",
      answer: "Start with the letter H. Think about an Atlantic tropical cyclone. ".repeat(7).trim(),
    }],
  };
  await page.addInitScript((deck) => localStorage.setItem("tilted.customDecks.v1", JSON.stringify([deck])), deck);
  await gotoApp(page);
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  await button("Quick Round").click();
  await button(deck.name).click();
  await button("Tilt Off").click();
  await button("Start Round").click();
  await button("Reveal Hint").focus();
  await page.keyboard.press("Enter");
  const card = page.getByRole("region", { name: "Current card" });
  await expect(card).toBeFocused();
  const topOffset = await card.evaluate((node) => node.querySelector("strong")!.getBoundingClientRect().top - node.getBoundingClientRect().top);
  expect(topOffset).toBeGreaterThanOrEqual(0);
  expect(topOffset).toBeLessThan(30);
  await page.keyboard.press("End");
  await expect.poll(() => card.evaluate((node) => node.scrollHeight - node.clientHeight - node.scrollTop)).toBeLessThan(2);
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("heading", { name: "Round Complete!" })).toBeVisible();
});

test("small landscape phones fit long prompts, undo a pass and return to results after canceling replay", async ({ page }) => {
  await page.setViewportSize({ width: 568, height: 320 });
  const deck = {
    ...customDeck,
    name: "Long prompts",
    cards: [
      { id: "one", prompt: "The great underwater archaeological discovery" },
      { id: "two", prompt: "A chocolate-covered strawberry" },
    ],
  };
  await page.addInitScript((deck) => {
    window.localStorage.setItem("tilted.customDecks.v1", JSON.stringify([deck]));
  }, deck);
  await gotoApp(page);
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  await button("Quick Round").click();
  await button(deck.name).click();
  await button("Tilt Off").click();
  await button("Start Round").click();
  const prompt = page.locator(".game-card h1");
  const card = page.locator(".game-card");
  await expect(button("Pass")).toBeVisible({ timeout: 6_000 });
  const first = await prompt.innerText();
  await page.evaluate(() => document.fonts.ready);
  expect(await card.evaluate((el) => el.scrollHeight - el.clientHeight)).toBeLessThanOrEqual(1);
  await expect(page.getByRole("region", { name: "Card Actions" })).toBeInViewport({ ratio: 1 });

  await page.keyboard.press("ArrowLeft");
  await expect(button("Pause")).toBeEnabled();
  await expect(prompt).not.toHaveText(first);
  expect(await card.evaluate((el) => el.scrollHeight - el.clientHeight)).toBeLessThanOrEqual(1);
  await page.keyboard.press("Escape");
  await expect(button("Resume")).toBeFocused();
  await button("Undo last").click();
  await expect(button("Resume")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(button("Pause")).toBeFocused();
  await expect(prompt).toHaveText(first);
  await button("Correct").click();
  await button("Pass").click();
  await expect(page.getByRole("region", { name: "Round score" })).toContainText("1 passed · 2 cards played");
  await button("Play Again").click();
  await button("Cancel").click();
  await expect(page.getByRole("heading", { name: "Round Complete!" })).toBeVisible();
});

test("K-pop clues fit beneath song titles in mobile landscape and support touch scoring", async ({ page }) => {
  await page.setViewportSize({ width: 667, height: 375 });
  await gotoApp(page);
  await page.getByRole("button", { name: "Quick Round" }).click();
  await page.getByRole("button", { name: "Search Decks", exact: true }).click();
  await page.getByRole("searchbox", { name: "Search Decks" }).fill("K-pop Song Clues");
  await page.getByRole("button", { name: "K-pop Song Clues", exact: true }).click();
  await page.getByRole("button", { name: "Tilt Off" }).click();
  await page.getByRole("button", { name: "Start Round" }).click();
  const clue = page.locator(".game-card__clue");
  await expect(clue).toBeVisible({ timeout: 6_000 });
  const cardBox = await page.locator(".game-card").boundingBox();
  const clueBox = await clue.boundingBox();
  const titleBox = await page.locator(".game-card h1").boundingBox();
  expect(cardBox).not.toBeNull();
  expect(clueBox).not.toBeNull();
  expect(titleBox).not.toBeNull();
  expect(titleBox!.y).toBeGreaterThanOrEqual(cardBox!.y);
  expect(clueBox!.y).toBeGreaterThanOrEqual(titleBox!.y + titleBox!.height);
  expect(clueBox!.y + clueBox!.height).toBeLessThanOrEqual(cardBox!.y + cardBox!.height);
  await page.getByRole("button", { name: "Correct", exact: true }).click();
  await expect(page.locator(".game-hud")).toContainText("Score1");
});

test("filters narrow the real library and keep the longest topic clear of its chevron", async ({ page }) => {
  await gotoApp(page);
  const click = (name: string) => page.getByRole("button", { name, exact: true }).click();
  await click("Quick Round");
  await click("4th Grade Math Review");
  await click("Advanced Settings");
  await page.getByRole("combobox", { name: "Difficulty" }).selectOption("hard");
  await page.getByText("Subcategory", { exact: true }).first().click();
  await expect(page.getByRole("radio", { name: "Operations", exact: true })).toBeDisabled();
  await page.getByRole("radio", { name: "Multiplication and division" }).click();
  for (const width of [320, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    const { inset, gap } = await page.locator(".subcategory-value").evaluate(async (node) => {
      await document.fonts.ready;
      const style = getComputedStyle(node);
      const inset = parseFloat(style.paddingRight);
      const text = new Range();
      text.selectNodeContents(node.firstChild!);
      const end = node.getBoundingClientRect().right - parseFloat(style.borderRightWidth);
      const gap = end - inset - parseFloat(getComputedStyle(node, "::after").width) - text.getBoundingClientRect().right;
      return { inset, gap };
    });
    expect(inset).toBeGreaterThanOrEqual(12);
    expect(gap).toBeGreaterThanOrEqual(12);
  }
  await click("Advanced Settings");
  await expect(page.getByRole("main").getByRole("status")).toContainText("3 of 50 cards");
  await click("Reset filters");
  await expect(page.getByText("3 of 50 cards")).toHaveCount(0);
});
