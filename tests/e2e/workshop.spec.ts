import { expect, test } from "@playwright/test";

const libraryKey = "tilted.customDecks.v1";

test("a large exported deck opens as a new copy without replacing existing work", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  const deck = {
    id: "source",
    name: "Science",
    cards: Array.from({ length: 500 }, (_, index) => ({
      id: `prompt-${index}`, prompt: `Question ${index + 1}`,
      answer: "A".repeat(500), clue: "C".repeat(500),
    })),
  };
  await page.goto("/");
  await page.getByRole("button", { name: "Create/Edit Decks" }).click();
  await page.getByRole("button", { name: "New", exact: true }).click();
  await page.getByLabel("Deck Name", { exact: true }).fill("Keep this one");
  const json = Buffer.from(JSON.stringify(deck));
  expect(json.byteLength).toBeGreaterThan(500_000);
  const upload = () => page.getByLabel("Choose a deck or library file").setInputFiles({
    name: "science.json", mimeType: "application/json", buffer: json,
  });
  await upload();
  await page.getByRole("button", { name: "Cancel" }).click();
  await expect(page.getByLabel("Deck Name", { exact: true })).toHaveValue("Keep this one");
  await upload();
  await page.getByRole("button", { name: "Import Deck", exact: true }).click();
  await expect(page.getByLabel("Deck Name", { exact: true })).toHaveValue("Science Copy");
  await expect(page.getByText("Page 1 of 17")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  const find = page.getByRole("searchbox", { name: "Find a card" });
  await find.fill("question 500");
  await find.press("Enter");
  const lastPrompt = page.getByRole("textbox", { name: "Prompt", exact: true }).last();
  await expect(lastPrompt).toBeFocused();
  await expect(lastPrompt).toHaveValue("Question 500");
  await expect(page.getByText("Page 17 of 17")).toBeVisible();
  await page.reload();
  await page.getByRole("button", { name: "Create/Edit Decks" }).click();
  const decks = await page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? "[]"), libraryKey);
  expect(decks.map(({ name }: { name: string }) => name)).toEqual(["Keep this one", "Science Copy"]);
  expect(decks[1].cards[499]).toMatchObject({ prompt: "Question 500", answer: "A".repeat(500), clue: "C".repeat(500) });
  expect(decks[1].id).not.toBe("source");
});

test("a full browser keeps unsaved edits available for export and allows an explicit exit", async ({ page }) => {
  await page.addInitScript((key) => {
    const save = Storage.prototype.setItem;
    Storage.prototype.setItem = function (name, value) {
      if (name === key) throw new DOMException("Quota exceeded", "QuotaExceededError");
      save.call(this, name, value);
    };
  }, libraryKey);
  await page.goto("/");
  await page.getByRole("button", { name: "Create/Edit Decks" }).click();
  await page.getByRole("button", { name: "New", exact: true }).click();
  await page.getByRole("textbox", { name: "Prompt", exact: true }).fill("Save me");
  await page.getByRole("button", { name: "Done" }).click();
  await expect(page.getByRole("alert")).toContainText("storage is full");
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export Draft" }).click();
  const draft = await download;
  const stream = await draft.createReadStream();
  let content = "";
  for await (const chunk of stream) content += chunk;
  expect(JSON.parse(content)[0].cards[0].prompt).toBe("Save me");
  await page.getByRole("button", { name: "Discard Draft" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Discard Draft" }).click();
  await expect(page.getByRole("button", { name: "Quick Round" })).toBeVisible();
});

for (const width of [320, 1280]) {
  test(`the workshop category fits completely at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/");
    await page.getByRole("button", { name: "Create/Edit Decks" }).click();
    await page.getByRole("button", { name: "New", exact: true }).click();
    await page.getByText("Copy a Starter").click();
    const category = page.getByRole("combobox", { name: "Starter category" });
    await category.selectOption({ label: "Animals" });
    await expect(page.getByRole("button", { name: /Common Animals/ }).first()).toBeVisible();
    const { inset, gap } = await category.evaluate(async (node) => {
      await document.fonts.ready;
      const select = node as HTMLSelectElement;
      const style = getComputedStyle(select);
      const ctx = document.createElement("canvas").getContext("2d")!;
      ctx.font = [style.fontStyle, style.fontWeight, style.fontSize, style.fontFamily].join(" ");
      const widest = Math.max(...Array.from(select.options, (option) => ctx.measureText(option.label).width));
      const inset = Number(style.backgroundPositionX.match(/([\d.]+)px/)?.[1]);
      const gap = select.clientWidth - inset - parseFloat(style.backgroundSize) - parseFloat(style.paddingLeft) - widest;
      return { inset, gap };
    });
    expect(inset).toBeGreaterThanOrEqual(12);
    expect(gap).toBeGreaterThanOrEqual(12);
  });
}
