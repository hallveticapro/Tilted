import { describe, expect, it } from "vitest";
import { builtInDecks } from "../data/builtInDecks";
import type { Deck } from "../types";
import { getCardFilters, getRoundCards } from "./roundSettings";

const all = { difficultyFilter: "all", subcategoryFilter: "" } as const;

describe("card filters", () => {
  it("offers exactly the counts each combination can play in the full library", () => {
    for (const deck of builtInDecks) {
      const { difficulties, subcategories } = getCardFilters(deck, all);
      expect(getRoundCards(deck, all)).toEqual(deck.cards);
      for (const difficultyFilter of ["all" as const, ...difficulties.keys()]) {
        for (const subcategoryFilter of ["", ...subcategories.keys()]) {
          const settings = { difficultyFilter, subcategoryFilter };
          const options = getCardFilters(deck, settings);
          const count = getRoundCards(deck, settings).length;
          if (difficultyFilter !== "all") expect(options.difficulties.get(difficultyFilter)).toBe(count);
          if (subcategoryFilter) expect(options.subcategories.get(subcategoryFilter)).toBe(count);
        }
      }
    }
  });

  it("hides uniform metadata but keeps a single useful tag in a partially labeled deck", () => {
    const deck: Deck = { id: "demo", name: "Demo", cards: [
      { id: "a", prompt: "Wolf", category: "Canines", difficulty: "medium" },
      { id: "b", prompt: "Fox", category: "Canines", difficulty: "medium" },
    ] };
    expect(getCardFilters(deck, all)).toEqual({ difficulties: new Map(), subcategories: new Map() });
    deck.cards.push({ id: "c", prompt: "Tiger" });
    expect(getCardFilters(deck, all)).toEqual({
      difficulties: new Map([["medium", 2]]), subcategories: new Map([["Canines", 2]]),
    });
  });
});
