import type { Deck, Difficulty, RoundSettings, SensitivityPreset } from "../types";

export const tiltThresholds: Record<SensitivityPreset, number> = {
  gentle: 32,
  standard: 40,
  deliberate: 48,
};

type Filters = Pick<RoundSettings, "difficultyFilter" | "subcategoryFilter">;

export function getRoundCards(deck: Deck, { difficultyFilter, subcategoryFilter }: Filters) {
  return deck.cards.filter((card) =>
    (difficultyFilter === "all" || card.difficulty === difficultyFilter) &&
    (!subcategoryFilter || card.category === subcategoryFilter),
  );
}

export function getCardFilters({ cards }: Deck, { difficultyFilter, subcategoryFilter }: Filters) {
  const difficulties = new Map<Difficulty, number>();
  const subcategories = new Map<string, number>();
  let ungraded = false;
  let ungrouped = false;
  for (const { category, difficulty } of cards) {
    if (difficulty) {
      const matches = !subcategoryFilter || category === subcategoryFilter;
      difficulties.set(difficulty, (difficulties.get(difficulty) ?? 0) + Number(matches));
    } else ungraded = true;
    if (category) {
      const matches = difficultyFilter === "all" || difficulty === difficultyFilter;
      subcategories.set(category, (subcategories.get(category) ?? 0) + Number(matches));
    } else ungrouped = true;
  }
  if (difficulties.size === 1 && !ungraded) difficulties.clear();
  if (subcategories.size === 1 && !ungrouped) subcategories.clear();
  return { difficulties, subcategories };
}
