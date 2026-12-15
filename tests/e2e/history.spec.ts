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
  const click = (name: string) => page.getByRole("button", { name, exact: true }).click();
  await click("Quick Round");
  await click("Rescue deck");
  await click("Tilt Off");
  await click("Start Round");
  await click("Correct");
  await expect(page.getByRole("alert")).toContainText("1 round is only in this tab");
  await expect(other.getByText("Rescue deck")).toHaveCount(0);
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
