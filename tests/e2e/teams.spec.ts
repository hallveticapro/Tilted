import { expect, test } from "@playwright/test";

test("team handoff, exit protection, turn review, and a scoreless rematch with the next guesser", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("tilted.customDecks.v1", JSON.stringify([{
    id: "team-deck", name: "Friday Review", cards: [{ id: "a", prompt: "Mount Fuji", clue: "A Japanese volcano" }],
  }])));
  await page.setViewportSize({ width: 844, height: 390 });
  await page.goto("/");
  const canLeave = () => page.evaluate(() => window.dispatchEvent(new Event("beforeunload", { cancelable: true })));
  const click = (name: string | RegExp) => page.getByRole("button", { name, exact: true }).click();
  await click("Team Game");
  await page.getByLabel("Team 1 name").fill("Falcons");
  await page.getByLabel("Team 2 name").fill("Badgers");
  await page.getByLabel("Falcons players").fill("June, Jules");
  await page.getByLabel("Badgers players").fill("Ryan, Quinn");
  await page.getByLabel("Total rounds").selectOption("2");
  await click("Choose a Deck");
  await click("Friday Review");

  await expect(page.getByText(/Hand the phone to/)).toContainText("June from Falcons");
  await click("Set Up Round");
  await click("Tilt Off");
  await click("Start Round");
  await expect(page.getByRole("button", { name: "Correct" })).toBeVisible();
  expect(await canLeave()).toBe(false);
  await click("Correct");
  await click("Next Team");
  expect(await canLeave()).toBe(false);

  await click("Quit Team Game");
  await expect(page.getByRole("button", { name: "Keep Playing" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "Quit Team Game" })).toBeFocused();
  await expect(page.getByText(/Hand the phone to/)).toContainText("Ryan from Badgers");
  await click("Set Up Round");
  await click("Start Round");
  await click("Pass");
  const standings = page.getByRole("list", { name: "Final standings" });
  await expect(standings).toBeVisible();
  await page.setViewportSize({ width: 320, height: 568 });
  await expect(page.getByRole("region", { name: "Game result" })).toContainText("Falcons");
  expect(await canLeave()).toBe(true);
  await click(/Badgers · Ryan/);
  await expect(page.getByText("Mount Fuji")).toBeVisible();
  await expect(page.getByText("A Japanese volcano")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await click("Rematch");
  await expect(page.getByText(/Hand the phone to/)).toContainText("Quinn from Badgers");
  await expect(page.getByLabel("0 points")).toHaveCount(2);
  const saved = await page.evaluate(() => localStorage.getItem("tilted.roundHistory.v1"));
  expect(JSON.parse(saved!)).toHaveLength(2);
  expect(saved).not.toMatch(/Ryan|Quinn|June|Jules|Falcons|Badgers/);
  await click("Set Up Round");
  await expect(page.getByText("Friday Review", { exact: true })).toBeVisible();
});

test("both teams see fresh cards after a turn ends at the pass limit", async ({ page }) => {
  await page.addInitScript(() => {
    Math.random = () => 0.99;
    localStorage.setItem("tilted.customDecks.v1", JSON.stringify([{
      id: "space", name: "Night Sky",
      cards: ["Mars", "Venus", "Saturn", "Neptune", "Jupiter", "Mercury"].map((prompt) => ({ id: prompt, prompt })),
    }]));
  });
  await page.setViewportSize({ width: 844, height: 390 });
  await page.goto("/");
  const click = (name: string) => page.getByRole("button", { name, exact: true }).click();
  await click("Team Game");
  await page.getByLabel("Total rounds").selectOption("2");
  await click("Choose a Deck");
  await click("Night Sky");
  const played: string[] = [];
  for (let turn = 0; turn < 2; turn++) {
    if (turn) await click("Next Team");
    await click("Set Up Round");
    if (!turn) {
      await click("Tilt Off");
      await click("Advanced Settings");
      await page.getByLabel("Optional Pass Limit").selectOption("3");
    }
    await click("Start Round");
    for (let pass = 0; pass < 3; pass++) {
      await expect(page.getByRole("button", { name: "Pass", exact: true })).toBeEnabled();
      played.push(await page.getByRole("heading", { level: 1 }).innerText());
      await click("Pass");
    }
  }
  await expect(page.getByRole("heading", { name: "Game Complete!" })).toBeVisible();
  expect(new Set(played).size).toBe(6);
});
