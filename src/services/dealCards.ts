import type { Card, RoundResult } from "../types";

export function shuffleCards<T>(items: readonly T[]): T[] {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [result[index], result[swapIndex]] = [result[swapIndex], result[index]];
  }
  return result;
}

export function dealCards(
  eligible: readonly Card[],
  deckId: string,
  rounds: readonly Pick<RoundResult, "deckId" | "outcomes">[] = [],
  endOfCycle?: string,
): Card[] {
  const cards = shuffleCards(eligible);
  if (cards.length < 2 || (!rounds.length && !endOfCycle)) return cards;

  const plays = new Map<string, number>();
  let lastId: string | undefined;
  for (const round of rounds) {
    if (round.deckId !== deckId) continue;
    for (const { card } of round.outcomes) {
      plays.set(card.id, (plays.get(card.id) ?? 0) + 1);
      lastId = card.id;
    }
  }
  const count = (card: Card) => plays.get(card.id) ?? 0;
  if (plays.size) cards.sort((a, b) => count(a) - count(b));
  if (cards[0].id === (endOfCycle ?? lastId)) {
    let boundary = 2;
    while (boundary < cards.length && count(cards[boundary]) === count(cards[1])) boundary++;
    const next = 1 + Math.floor(Math.random() * (boundary - 1));
    [cards[0], cards[next]] = [cards[next], cards[0]];
  }
  return cards;
}
