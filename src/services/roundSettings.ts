import type { Deck, RoundSettings, SensitivityPreset } from "../types";

export const tiltThresholds: Record<SensitivityPreset, number> = {
  gentle: 32,
  standard: 40,
  deliberate: 48,
};

export function getRoundCards(deck: Deck, { difficultyFilter, subcategoryFilter }: RoundSettings) {
  return deck.cards.filter((card) =>
    (difficultyFilter === "all" || card.difficulty === difficultyFilter) &&
    (!subcategoryFilter || card.category === subcategoryFilter),
  );
}
