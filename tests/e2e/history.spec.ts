import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";

const historyKey = "tilted.roundHistory.v1";

test("a score survives a blocked write, can be retried, and clears across tabs", async ({ page, context }) => {
  const other = await context.newPage();
  await other.goto("/");
  await other.getByRole("button", { name: "Round History" }).click();
  await page.addInitScript((key) => {
    localStorage.setItem("tilted.customDecks.v1", JSON.stringify([{
      id: "history-round", name: "Rescue deck", cards: [{ id: "c", prompt: "The Andes" }],
    }]));
    const save = Storage.prototype.setItem;
    Storage.prototype.setItem = function (name, value) {
      if (name === key) {
        Storage.prototype.setItem = save;
        throw new DOMException("Quota exceeded", "QuotaExceededError");
      }
      save.call(this, name, value);
    };
  }, historyKey);
  await page.setViewportSize({ width: 844, height: 390 });
  await page.goto("/");
  const canLeave = () => page.evaluate(() => window.dispatchEvent(new Event("beforeunload", { cancelable: true })));
  const click = (name: string) => page.getByRole("button", { name, exact: true }).click();
  await click("Quick Round");
  await click("Rescue deck");
  await click("Tilt Off");
  await click("Start Round");
  await click("Correct");
  await expect(page.getByRole("alert")).toContainText("1 round is only in this tab");
  await expect(other.getByText("Rescue deck")).toHaveCount(0);
  expect(await canLeave()).toBe(false);
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    click("Export unsaved CSV"),
  ]);
  const scores = await readFile(await download.path(), "utf8");
  expect(scores).toContain("Rescue deck");
  expect(scores).not.toContain("The Andes");
  await click("Try again");
  await expect(page.getByText("1 round is only in this tab")).toHaveCount(0);
  await expect(other.getByText("Rescue deck")).toBeVisible();
  expect(await canLeave()).toBe(true);

  await click("Home");
  await click("Round History");
  await page.evaluate(() => {
    const remove = Storage.prototype.removeItem;
    Storage.prototype.removeItem = () => {
      Storage.prototype.removeItem = remove;
      throw new DOMException("Denied", "SecurityError");
    };
  });
  await click("Clear history");
  await click("Clear History");
  await expect(page.getByRole("alert")).toContainText("couldn’t clear history");
  await expect(page.getByText("Rescue deck")).toBeVisible();
  await click("Clear history");
  await click("Clear History");
  await expect(other.getByText(/No rounds played yet/)).toBeVisible();
  await expect(page.getByText(/No rounds played yet/)).toBeVisible();
  expect(await page.evaluate((key) => localStorage.getItem(key), historyKey)).toBeNull();
});

test("preserves and downloads the exact original of unreadable history", async ({ page }) => {
  const original = '["broken history", ';
  await page.addInitScript(({ key, raw }) => localStorage.setItem(key, raw), { key: historyKey, raw: original });
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto("/");
  await page.getByRole("button", { name: "Round History" }).click();
  await expect(page.getByRole("alert")).toContainText("Saved history is unreadable");
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "Download original history" }).click(),
  ]);
  expect(await readFile(await download.path(), "utf8")).toBe(original);
  expect(await page.evaluate((key) => localStorage.getItem(key), historyKey)).toBe(original);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test("practice uses the recorded missed cards even if the original deck changed", async ({ page }) => {
  const card = { id: "one", prompt: "Tectonic plates", clue: "Pieces of the crust", answer: "They move slowly" };
  const key = "tilted.customDecks.v1";
  const library = JSON.stringify([{ id: "geology", name: "Earth science", cards: [{ id: "two", prompt: "Volcano" }] }]);
  await page.setViewportSize({ width: 844, height: 390 });
  await page.addInitScript(({ key, historyKey, library, card }) => {
    localStorage.setItem(key, library);
    localStorage.setItem(historyKey, JSON.stringify([{
      id: "old", deckId: "geology", deckName: "Earth science", durationSeconds: 30, gameMode: "teams",
      completedAt: "2026-12-13T12:00:00Z", outcomes: [{ card, outcome: "pass" }], correctCards: [], passedCards: [card],
    }]));
  }, { key, historyKey, library, card });
  await page.goto("/");
  const click = (name: string | RegExp) => page.getByRole("button", { name, exact: true }).click();
  await click("Round History");
  await click(/Review cards from Earth science/);
  await click("Practice 1 missed card");
  await expect(page.getByText("Practice · Earth science")).toBeVisible();
  await click("Tilt Off");
  await click("Start Round");
  await expect(page.getByText("Tectonic plates", { exact: true })).toBeVisible({ timeout: 8_000 });
  await expect(page.getByText("Pieces of the crust", { exact: true })).toBeVisible();
  await click("Pass");
  await expect(page.getByRole("button", { name: "Practice 1 missed card" })).toBeVisible();
  const rounds = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!), historyKey);
  expect(rounds[0]).toMatchObject({ gameMode: "quick", deckId: "practice:geology", passedCards: [card] });
  expect(rounds[1].deckId).toBe("geology");
  expect(await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!), key)).toEqual(JSON.parse(library));
});

test("mixed history stays downloadable until explicitly repaired", async ({ page }) => {
  const good = {
    id: "good", completedAt: "2026-09-20T12:00:00Z", gameMode: "teams", deckId: "sky",
    deckName: "Night sky", durationSeconds: 60, outcomes: [], correctCards: [], passedCards: [],
  };
  const raw = JSON.stringify([{ id: "unreadable" }, { ...good, playerName: "Private" }], null, 2);
  await page.addInitScript(({ key, raw }) => localStorage.setItem(key, raw), { key: historyKey, raw });
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto("/");
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  await button("Round History").click();
  await expect(page.getByRole("alert")).toContainText("Some saved rounds or cards are damaged");
  await expect(page.getByText("Night sky", { exact: true })).toBeVisible();
  await expect(page.getByText("Private")).toHaveCount(0);
  await button("Keep readable rounds").click();
  await expect(button("Cancel")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(button("Keep readable rounds")).toBeFocused();
  const [download] = await Promise.all([page.waitForEvent("download"), button("Download original history").click()]);
  expect(await readFile(await download.path(), "utf8")).toBe(raw);
  expect(await page.evaluate((key) => localStorage.getItem(key), historyKey)).toBe(raw);
  await button("Keep readable rounds").click();
  await button("Replace history").click();
  await expect(page.getByRole("alert")).toHaveCount(0);
  const saved = await page.evaluate((key) => localStorage.getItem(key), historyKey);
  expect(JSON.parse(saved!)).toEqual([good]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test("a broken clue preserves its prompt and the original file until repair", async ({ page }) => {
  const card = { id: "c", prompt: "Friction", answer: "A force", clue: 42 };
  const raw = JSON.stringify([{
    id: "physics", completedAt: "2026-12-01T12:00:00Z", gameMode: "quick", deckId: "class",
    deckName: "Science", durationSeconds: 60, outcomes: [{ card, outcome: "pass" }],
    correctCards: [], passedCards: [card], teamName: "Private",
  }]);
  await page.addInitScript(({ key, raw }) => localStorage.setItem(key, raw), { key: historyKey, raw });
  await page.goto("/");
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  await button("Round History").click();
  await expect(page.getByRole("alert")).toContainText("Some saved rounds or cards are damaged");
  await page.getByRole("button", { name: /Review cards from Science/ }).click();
  await expect(page.getByText("Friction", { exact: true })).toBeVisible();
  const [download] = await Promise.all([page.waitForEvent("download"), button("Download original history").click()]);
  expect(await readFile(await download.path(), "utf8")).toBe(raw);
  expect(await page.evaluate((key) => localStorage.getItem(key), historyKey)).toBe(raw);
  await button("Keep readable rounds").click();
  await button("Replace history").click();
  await expect(page.getByRole("alert")).toHaveCount(0);
  const saved = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!), historyKey);
  expect(saved[0].passedCards).toEqual([{ id: "c", prompt: "Friction", answer: "A force" }]);
  expect(saved[0]).not.toHaveProperty("teamName");
});
