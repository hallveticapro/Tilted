import { describe, expect, it, vi } from "vitest";
import {
  CUSTOM_DECKS_KEY,
  CUSTOM_DECKS_RECOVERY_KEY,
  MAX_CARDS_PER_DECK,
  MAX_IMPORT_BYTES,
  MAX_LIBRARY_IMPORT_BYTES,
  MAX_LIBRARY_STORAGE_BYTES,
  copyDeck,
  cardsFromCsv,
  cardsFromLines,
  exportDeck,
  exportDeckCsv,
  exportDeckLibrary,
  importDeck,
  importDeckLibrary,
  loadCustomDecks,
  openDeckStorage,
  importDeckBackup,
  saveCustomDecks,
  validateDeck,
} from "./deckStorage";
import type { Deck } from "../types";

const sampleDeck: Deck = {
  id: "deck-1",
  name: "Review",
  category: "Science",
  cards: [{ id: "card-1", prompt: "A push or a pull", answer: "Force" }],
};

describe("deckStorage", () => {
  it("round trips valid custom decks through local storage", () => {
    saveCustomDecks([sampleDeck]);

    expect(loadCustomDecks()).toEqual([{ ...sampleDeck, builtIn: false }]);
  });

  it("returns an empty list for malformed stored data", () => {
    localStorage.setItem(CUSTOM_DECKS_KEY, "{not-json");

    expect(loadCustomDecks()).toEqual([]);
    expect(localStorage.getItem(CUSTOM_DECKS_RECOVERY_KEY)).toBe("{not-json");
    expect(localStorage.getItem(CUSTOM_DECKS_KEY)).toBe("[]");
  });

  it("moves saved decks from the previous app namespace", () => {
    const previousKey = ["tilt", "frenzy.customDecks.v1"].join("");
    localStorage.setItem(previousKey, JSON.stringify([sampleDeck]));

    expect(loadCustomDecks()).toEqual([{ ...sampleDeck, builtIn: false }]);
    expect(localStorage.getItem(CUSTOM_DECKS_KEY)).not.toBeNull();
    expect(localStorage.getItem(previousKey)).toBeNull();
  });

  it("rejects decks with missing cards or blank prompts", () => {
    expect(() => validateDeck({ name: "No Cards", cards: [] })).toThrow(
      "Add at least one card",
    );
    expect(() => validateDeck({ name: "Blank", cards: [{ prompt: " " }] })).toThrow(
      "Every card needs a prompt",
    );
  });

  it("imports pasted prompts one non-empty line at a time", () => {
    const cards = cardsFromLines(" one \n\n two\r\nthree ");

    expect(cards.map(({ prompt }) => prompt)).toEqual(["one", "two", "three"]);
  });

  it("exports and imports full JSON decks with fresh IDs", () => {
    const imported = importDeck(exportDeck(sampleDeck));

    expect(imported.name).toBe("Review Imported");
    expect(imported.id).not.toBe(sampleDeck.id);
    expect(imported.cards[0]).toMatchObject({
      prompt: "A push or a pull",
      answer: "Force",
    });
    expect(imported.cards[0].id).not.toBe(sampleDeck.cards[0].id);
  });

  it("salvages valid stored decks and preserves the malformed payload", () => {
    localStorage.setItem(
      CUSTOM_DECKS_KEY,
      JSON.stringify([sampleDeck, { id: "bad", name: "Broken", cards: [] }]),
    );

    expect(loadCustomDecks()).toEqual([{ ...sampleDeck, builtIn: false }]);
    expect(localStorage.getItem(CUSTOM_DECKS_RECOVERY_KEY)).not.toBeNull();
  });

  it("deduplicates pasted prompts and rejects oversized decks", () => {
    const cards = cardsFromLines("One\none\nTwo");
    expect(cards.map(({ prompt }) => prompt)).toEqual(["One", "Two"]);

    expect(() =>
      validateDeck({
        name: "Too Many",
        cards: Array.from({ length: MAX_CARDS_PER_DECK + 1 }, (_, index) => ({
          id: `card-${index}`,
          prompt: `Card ${index}`,
        })),
      }),
    ).toThrow(`up to ${MAX_CARDS_PER_DECK} cards`);
  });

  it("imports and exports spreadsheet-friendly CSV cards", () => {
    const csv = exportDeckCsv(sampleDeck);
    expect(csv).toContain("prompt,hint,category,difficulty");
    expect(cardsFromCsv(csv)).toMatchObject([
      { prompt: "A push or a pull", answer: "Force" },
    ]);
  });

  it("exports and restores a whole custom-deck library with fresh IDs", () => {
    const restored = importDeckLibrary(exportDeckLibrary([sampleDeck]));
    expect(restored).toHaveLength(1);
    expect(restored[0]).toMatchObject({ name: "Review Copy", builtIn: false });
    expect(restored[0].id).not.toBe(sampleDeck.id);
    expect(restored[0].cards[0].id).not.toBe(sampleDeck.cards[0].id);
  });
});


function quotaStorage(values: Record<string, string>, reject: (key: string, value: string) => boolean): Storage {
  return {
    getItem: (key: string) => values[key] ?? null,
    setItem: vi.fn((key: string, value: string) => {
      if (reject(key, value)) {
        throw new DOMException("Quota exceeded", "QuotaExceededError");
      }
      values[key] = value;
    }),
    removeItem: (key: string) => { delete values[key]; },
  } as unknown as Storage;
}

const legacyKey = ["tilt", "frenzy.customDecks.v1"].join("");
const largeDeck: Deck = {
  id: "large",
  name: "Large review",
  cards: Array.from({ length: MAX_CARDS_PER_DECK }, (_, index) => ({
    id: `card-${index}`,
    prompt: `${index} ${"P".repeat(230)}`,
    answer: "A".repeat(500),
    clue: "C".repeat(500),
  })),
};

describe("custom deck data safety", () => {
  it("loads a valid current library without writing it", () => {
    const original = JSON.stringify([sampleDeck]);
    const values = { [CUSTOM_DECKS_KEY]: original };
    const storage = quotaStorage(values, () => true);

    expect(loadCustomDecks(storage)).toMatchObject([sampleDeck]);
    expect(storage.setItem).not.toHaveBeenCalled();
    expect(values[CUSTOM_DECKS_KEY]).toBe(original);
  });

  it("persists generated identifiers so older decks stay stable across loads", () => {
    localStorage.setItem(CUSTOM_DECKS_KEY, JSON.stringify([{ name: "Older deck", cards: [{ prompt: "A card" }] }]));
    const first = loadCustomDecks();

    expect(first[0].id).toEqual(expect.any(String));
    expect(first[0].cards[0].id).toEqual(expect.any(String));
    expect(loadCustomDecks()).toEqual(first);
  });

  it.each([CUSTOM_DECKS_KEY, legacyKey])("preserves valid source %s when migration writes fail", (key) => {
    const original = JSON.stringify([sampleDeck]);
    const values = { [key]: original };
    const storage = quotaStorage(values, (_, value) => value !== "[]");

    expect(loadCustomDecks(storage)).toMatchObject([sampleDeck]);
    expect(values[key]).toBe(original);
    expect(Object.values(values)).not.toContain("[]");
  });

  it.each([CUSTOM_DECKS_KEY, legacyKey])("preserves malformed source %s when recovery cannot be saved", (key) => {
    const original = "{broken-original";
    const values = { [key]: original };
    const storage = quotaStorage(values, (_, value) => value !== "[]");

    expect(loadCustomDecks(storage)).toEqual([]);
    expect(values[key]).toBe(original);
    expect(Object.values(values)).not.toContain("[]");
    expect(() => saveCustomDecks([sampleDeck], storage)).toThrow("original deck data");
    expect(values[key]).toBe(original);
  });

  it("keeps malformed source intact when an older recovery copy already exists", () => {
    const original = "{new-broken";
    const recovery = "{older-broken";
    const values = { [CUSTOM_DECKS_KEY]: original, [CUSTOM_DECKS_RECOVERY_KEY]: recovery };
    const storage = quotaStorage(values, () => false);

    expect(loadCustomDecks(storage)).toEqual([]);
    expect(values).toEqual({ [CUSTOM_DECKS_KEY]: original, [CUSTOM_DECKS_RECOVERY_KEY]: recovery });
  });

  it("salvages valid decks without destroying the full payload when recovery fails", () => {
    const original = JSON.stringify([sampleDeck, { name: "Broken", cards: [] }]);
    const values = { [CUSTOM_DECKS_KEY]: original };
    const storage = quotaStorage(values, (_, value) => value !== "[]");

    expect(loadCustomDecks(storage)).toMatchObject([sampleDeck]);
    expect(values[CUSTOM_DECKS_KEY]).toBe(original);
  });

  it("can restore a saved library larger than the individual deck import limit", () => {
    saveCustomDecks([largeDeck]);
    const backup = exportDeckLibrary(loadCustomDecks());

    expect(backup.length).toBeGreaterThan(MAX_IMPORT_BYTES);
    expect(backup.length).toBeLessThan(MAX_LIBRARY_STORAGE_BYTES);
    const [restored] = importDeckLibrary(backup);
    expect(restored.cards.map(({ prompt, answer, clue }) => ({ prompt, answer, clue })))
      .toEqual(largeDeck.cards.map(({ prompt, answer, clue }) => ({ prompt, answer, clue })));
    expect(() => importDeck(backup)).toThrow("too large");
  });

  it("rejects oversized writes without replacing saved decks", () => {
    saveCustomDecks([sampleDeck]);
    const original = localStorage.getItem(CUSTOM_DECKS_KEY);
    const decks = Array.from({ length: 10 }, () => copyDeck(largeDeck));

    expect(() => saveCustomDecks(decks)).toThrow("too large to save");
    expect(localStorage.getItem(CUSTOM_DECKS_KEY)).toBe(original);
    expect(() => importDeckLibrary(" ".repeat(MAX_LIBRARY_IMPORT_BYTES + 1))).toThrow("too large");
  });

  it("preserves Unicode card content through a library backup", () => {
    const deck = { ...sampleDeck, name: "Révision 🧠", cards: [{ id: "unicode", prompt: "山と海 🦊", clue: "안녕하세요", answer: "Crème brûlée" }] };
    const [restored] = importDeckLibrary(exportDeckLibrary([deck]));
    expect(restored.cards[0]).toMatchObject({ prompt: "山と海 🦊", clue: "안녕하세요", answer: "Crème brûlée" });
  });

  it("keeps copied and imported names valid at the name limit", () => {
    const deck = { ...sampleDeck, name: "🧠".repeat(50) };
    const copied = copyDeck(deck);
    const imported = importDeck(exportDeck(deck));

    expect(copied.name.length).toBeLessThanOrEqual(100);
    expect(imported.name.length).toBeLessThanOrEqual(100);
    expect(() => validateDeck(copied)).not.toThrow();
    expect(() => validateDeck(imported)).not.toThrow();
    expect(() => saveCustomDecks(importDeckLibrary(exportDeckLibrary([deck])))).not.toThrow();
  });

  it("keeps single imports bounded at the existing character limit", () => {
    const json = exportDeck(sampleDeck);
    expect(importDeck(json.padEnd(MAX_IMPORT_BYTES, " "))).toMatchObject({ name: "Review Imported" });
    expect(() => importDeck(json.padEnd(MAX_IMPORT_BYTES + 1, " "))).toThrow("too large");
    expect(cardsFromLines("Card".padStart(MAX_IMPORT_BYTES, " "))).toMatchObject([{ prompt: "Card" }]);
    expect(() => cardsFromLines("x".repeat(MAX_IMPORT_BYTES + 1))).toThrow("too large");
    expect(cardsFromCsv("Card".padStart(MAX_IMPORT_BYTES, " "))).toMatchObject([{ prompt: "Card" }]);
    expect(() => cardsFromCsv("x".repeat(MAX_IMPORT_BYTES + 1))).toThrow("too large");
  });

  it("rejects duplicate card and deck identifiers", () => {
    expect(() => validateDeck({ ...sampleDeck, cards: [sampleDeck.cards[0], sampleDeck.cards[0]] })).toThrow("unique ID");
    expect(() => saveCustomDecks([sampleDeck, sampleDeck])).toThrow("unique ID");
  });

  it("quotes carriage returns and neutralizes spreadsheet formulas", () => {
    const csv = exportDeckCsv({ ...sampleDeck, cards: [{ id: "formula", prompt: '=HYPERLINK("https://example.test")', answer: "+SUM(A1)", clue: "@SUM(A1)", category: "First\rSecond" }] });
    const [card] = cardsFromCsv(csv);

    expect(card.prompt).toBe('\'=HYPERLINK("https://example.test")');
    expect(card.answer).toBe("'+SUM(A1)");
    expect(card.clue).toBe("'@SUM(A1)");
    expect(card.category).toBe("First\rSecond");
  });
});

describe("workshop revisions and recovery", () => {
  it.each([legacyKey, CUSTOM_DECKS_KEY])("exposes the untouched %s source even when a recovery write fails", (key) => {
    const raw = JSON.stringify([sampleDeck, { unsupported: true }]);
    const values = { [key]: raw };
    const storage = quotaStorage(values, () => true);
    expect(loadCustomDecks(storage)).toMatchObject([sampleDeck]);
    const editor = openDeckStorage(storage);
    expect(editor.original).toBe(raw);
    expect(editor.backup).toBeNull();
    expect(() => editor.save([sampleDeck])).toThrow("original deck data");
    expect(values).toEqual({ [key]: raw });
  });

  it("keeps the previous backup and the newly damaged source independently downloadable", () => {
    const values = { [CUSTOM_DECKS_KEY]: "{damaged", [CUSTOM_DECKS_RECOVERY_KEY]: "older" };
    const editor = openDeckStorage(quotaStorage(values, () => false));
    expect(editor.original).toBe("{damaged");
    expect(editor.backup).toBe("older");
    expect(() => editor.save([sampleDeck])).toThrow("original deck data");
    values[CUSTOM_DECKS_RECOVERY_KEY] = "newer";
    expect(editor.discardBackup()).toBe(false);
    expect(values[CUSTOM_DECKS_RECOVERY_KEY]).toBe("newer");
  });

  it("refuses to replace a library after a failed read even if writes still work", () => {
    const values = { [CUSTOM_DECKS_KEY]: "original", [legacyKey]: JSON.stringify([sampleDeck]) };
    const storage = quotaStorage(values, () => false);
    const get = storage.getItem;
    storage.getItem = (key: string) => {
      if (key === CUSTOM_DECKS_KEY) throw new DOMException("Blocked", "SecurityError");
      return get(key);
    };
    expect(loadCustomDecks(storage)).toEqual([]);
    expect(() => saveCustomDecks([sampleDeck], storage)).toThrow("could not be read");
    expect(storage.setItem).not.toHaveBeenCalled();
    expect(values[CUSTOM_DECKS_KEY]).toBe("original");
  });

  it("keeps a recovery copy if reading that key was blocked", () => {
    const values = { [CUSTOM_DECKS_KEY]: "{bad", [CUSTOM_DECKS_RECOVERY_KEY]: "original" };
    const storage = quotaStorage(values, () => false);
    const get = storage.getItem;
    storage.getItem = (key) => {
      if (key === CUSTOM_DECKS_RECOVERY_KEY) throw new DOMException("Blocked", "SecurityError");
      return get(key);
    };
    expect(loadCustomDecks(storage)).toEqual([]);
    expect(() => saveCustomDecks([sampleDeck], storage)).toThrow("original deck data");
    expect(storage.setItem).not.toHaveBeenCalled();
    expect(values[CUSTOM_DECKS_RECOVERY_KEY]).toBe("original");
  });

  it("checks both legacy and current versions when protecting a pending draft", () => {
    const values = { [legacyKey]: JSON.stringify([sampleDeck]) };
    const storage = quotaStorage(values, () => false);
    const editor = openDeckStorage(storage);
    values[legacyKey] = "[]";
    expect(() => editor.save([sampleDeck])).toThrow("another tab");
    expect(storage.setItem).not.toHaveBeenCalled();
  });

  it("accepts repeated local edits, then blocks a write if another tab changed the library", () => {
    const values: Record<string, string> = {};
    const storage = quotaStorage(values, () => false);
    const editor = openDeckStorage(storage);
    editor.save([sampleDeck]);
    editor.save([{ ...sampleDeck, name: "Second" }]);
    expect(loadCustomDecks(storage)[0].name).toBe("Second");
    values[CUSTOM_DECKS_KEY] = "[]";
    expect(() => editor.save([sampleDeck])).toThrow("another tab");
    expect(values[CUSTOM_DECKS_KEY]).toBe("[]");
  });

  it("restores full-size single-deck exports and complete libraries from a file", () => {
    const single = exportDeck(largeDeck);
    expect(single.length).toBeGreaterThan(MAX_IMPORT_BYTES);
    const [restored] = importDeckBackup(single);
    expect(restored.cards).toHaveLength(MAX_CARDS_PER_DECK);
    expect(restored.cards[MAX_CARDS_PER_DECK - 1]).toMatchObject({ prompt: largeDeck.cards[MAX_CARDS_PER_DECK - 1]?.prompt, clue: "C".repeat(500) });
    expect(restored.id).not.toBe(largeDeck.id);
    expect(importDeckBackup(exportDeckLibrary([largeDeck, sampleDeck]))).toHaveLength(2);
    expect(() => importDeckBackup(" ".repeat(MAX_LIBRARY_IMPORT_BYTES + 1))).toThrow("too large");
  });

  it("rejects excessive library counts before processing invalid card content", () => {
    expect(() => importDeckLibrary(JSON.stringify(Array.from({ length: 101 }, () => ({}))))).toThrow("100 custom decks");
  });
});
