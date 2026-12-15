import { describe, expect, it } from "vitest";
import type { Card, RoundCardResult } from "../types";
import { dealCards } from "./dealCards";

const deckId = "science";
const deck = Array.from({ length: 24 }, (_, i) => ({ id: String(i), prompt: `Term ${i}` }));
const round = (cards: Card[], id = deckId) => ({
  deckId: id,
  outcomes: cards.map((card, i): RoundCardResult => ({ card, outcome: i % 2 === 0 ? "pass" : "correct" })),
});

describe("team card order", () => {
  it("deals every eligible card once, with unused cards first, even after changing filters", () => {
    const cards = deck.slice(2, 8);
    const previous = [round(deck.slice(0, 5)), round(deck.slice(5, 8), "other")];
    const dealt = dealCards(Object.freeze(cards), deckId, previous);
    expect(new Set(dealt.slice(0, 3))).toEqual(new Set(deck.slice(5, 8)));
    expect(new Set(dealt)).toEqual(new Set(cards));
    expect(cards).toEqual(deck.slice(2, 8));
    expect(previous).toEqual([round(deck.slice(0, 5)), round(deck.slice(5, 8), "other")]);
  });

  it("keeps cycling from the last local card while preserving the other teams’ play counts", () => {
    const cards = deck.slice(0, 6);
    const rounds = [round(cards.slice(3))];
    for (const last of cards) {
      const next = dealCards(cards, deckId, rounds, last.id);
      expect(next[0]).not.toBe(last);
      expect(new Set(next.slice(0, 3))).toEqual(new Set(cards.slice(0, 3)));
    }
    expect(dealCards([], deckId, rounds)).toEqual([]);
    expect(dealCards([cards[0]], deckId, rounds, cards[0].id)).toEqual([cards[0]]);
  });

  it("keeps play counts balanced across short turns, empty turns and exhausted decks", () => {
    for (let size = 1; size <= deck.length; size++) {
      const cards = deck.slice(0, size);
      const rounds: ReturnType<typeof round>[] = [];
      const counts = new Map(cards.map(({ id }) => [id, 0]));
      let last;
      for (let turn = 0; turn < 32; turn++) {
        const dealt = dealCards(cards, deckId, rounds);
        expect(new Set(dealt)).toEqual(new Set(cards));
        if (size > 1) expect(dealt[0]).not.toBe(last);
        const played = dealt.slice(0, (turn * 11 + size) % (size + 1));
        for (const card of played) {
          counts.set(card.id, counts.get(card.id)! + 1);
          last = card;
          const spread = Math.max(...counts.values()) - Math.min(...counts.values());
          expect(spread).toBeLessThanOrEqual(1);
        }
        rounds.push(round(played));
      }
    }
  });
});
