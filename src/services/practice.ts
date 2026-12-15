import type { Deck, RoundResult } from "../types";

export function originalDeckId(id: string) {
  return id.replace(/^practice:/, "");
}

export function practiceDeck(round: RoundResult): Deck | null {
  const missed = new Map(round.passedCards.map((card) => [card.id, card]));
  for (const { outcome, card } of round.outcomes) {
    if (outcome === "correct") missed.delete(card.id);
    else missed.set(card.id, card);
  }
  if (!missed.size) return null;
  return {
    id: `practice:${originalDeckId(round.deckId)}`,
    name: `Practice · ${round.deckName.replace(/^Practice · /, "")}`,
    cards: [...missed.values()],
  };
}
