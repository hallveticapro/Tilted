import { describe, expect, it } from "vitest";
import type { RoundResult } from "../types";
import { practiceDeck } from "./practice";

const triangle = { id: "a", prompt: "Triangle", clue: "Three edges", answer: "3 sides" };
const cube = { id: "b", prompt: "Cube" };
const round: RoundResult = {
  id: "one", deckId: "geometry", deckName: "Geometry", durationSeconds: 30, gameMode: "teams",
  playerName: "Private name", teamName: "Private team", completedAt: "2026-01-01",
  outcomes: [], passedCards: [triangle, cube, triangle], correctCards: [],
};

describe("practice from a saved round", () => {
  it("uses only the last outcome for every possible 8-guess sequence", () => {
    for (let bits = 0; bits < 256; bits++) {
      const outcomes: RoundResult["outcomes"] = Array.from({ length: 8 }, (_, i) => ({
        card: i % 2 ? triangle : cube, outcome: bits & (1 << i) ? "correct" : "pass",
      }));
      const set = practiceDeck({ ...round, outcomes });
      const expected = outcomes.slice(-2).filter((item) => item.outcome === "pass").map((item) => item.card.id);
      expect(set?.cards.map((card) => card.id).sort() ?? []).toEqual(expected.sort());
      if (!expected.length) expect(set).toBeNull();
    }
  });

  it("preserves legacy clues and answers without mutating the source or carrying roster details", () => {
    const practice = practiceDeck(round)!;
    expect(practice).toEqual({ id: "practice:geometry", name: "Practice · Geometry", cards: [triangle, cube] });
    expect(round.passedCards).toEqual([triangle, cube, triangle]);
    expect(practiceDeck({ ...round, deckName: practice.name, deckId: practice.id })).toEqual(practice);
  });
});
