import { describe, expect, it } from "vitest";
import type { Deck } from "../types";
import { getRoundCards } from "../services/roundSettings";
import { builtInDecks } from "./builtInDecks";
import { applyEducationTopics } from "./educationTopics";

const reviewDeckIds = new Set(["math-review", "science-review", "vocabulary"]);
const education = builtInDecks.filter((deck) => deck.category === "Education").map((deck): Deck => ({
  ...deck,
  cards: deck.cards.map((card) => !reviewDeckIds.has(deck.id) || card.id.includes("-extra-")
    ? { ...card, category: deck.name, difficulty: "easy" }
    : card),
}));

function withoutTopics(deck: Deck) {
  return {
    ...deck,
    cards: deck.cards.map(({ category: _category, difficulty: _difficulty, ...card }) => card),
  };
}

describe("education card topics", () => {
  it("gives every generic education card an authored topic while preserving all other card and deck fields", () => {
    expect(education).toHaveLength(10);
    expect(education.flatMap((deck) => deck.cards.filter((card) => card.category === deck.name))).toHaveLength(428);
    for (const original of education) {
      const before = JSON.stringify(original);
      const deck = applyEducationTopics(original);
      expect(JSON.stringify(original)).toBe(before);
      expect(withoutTopics(deck)).toEqual(withoutTopics(original));
      for (const [index, card] of original.cards.entries()) {
        if (card.category === original.name) {
          expect(deck.cards[index].category, `${original.id}: ${card.prompt}`).not.toBe(original.name);
          expect(deck.cards[index].difficulty).toMatch(/^(easy|medium|hard)$/);
        } else {
          expect(deck.cards[index]).toBe(card);
        }
      }
      expect(new Set(deck.cards.map((card) => card.category)).size).toBeGreaterThan(1);
      expect(new Set(deck.cards.map((card) => card.difficulty)).size).toBeGreaterThan(1);
      expect(applyEducationTopics(deck)).toBe(deck);
      expect(builtInDecks.find(({ id }) => id === deck.id)).toEqual(deck);
    }
  });

  it.each([
    ["science-review", "Force and motion", ["Force", "Friction", "Gravity", "Speed", "Vibration"]],
    ["science-review", "Properties of matter", ["Liquid", "Mass", "Volume", "Density"]],
    ["science-review", "Forms of energy", ["Light energy", "Solar energy", "Thermal energy"]],
    ["math-review", "Fractions", ["Numerator", "Denominator", "Improper fraction", "Mixed number"]],
  ] as const)("keeps related starter and expansion cards together in %s under %s", (deckId, subcategoryFilter, examples) => {
    const deck = builtInDecks.find(({ id }) => id === deckId)!;
    const cards = getRoundCards(deck, { difficultyFilter: "all", subcategoryFilter });
    expect(cards.map((card) => card.prompt)).toEqual(expect.arrayContaining([...examples]));
  });

  it.each([
    ["science-review", "Refraction", "Light", "hard"],
    ["math-review", "Divisor", "Multiplication and division", "easy"],
    ["vocabulary", "Simile", "Figurative language", "medium"],
    ["us-states", "Hawaii", "West", "easy"],
    ["us-states", "West Virginia", "South", "hard"],
    ["world-landmarks", "Petra", "Asia", "hard"],
    ["world-landmarks", "Easter Island", "Oceania", "hard"],
    ["space-astronomy", "UFO", "Science fiction", "easy"],
    ["space-astronomy", "Meteorite", "Solar system", "hard"],
    ["dinosaurs", "Mosasaurus", "Other prehistoric animals", "medium"],
    ["weather-words", "Tsunami", "Other natural events", "medium"],
    ["human-body", "Tendon", "Bones and movement", "medium"],
    ["school-subjects", "Civics", "Social studies", "medium"],
  ])("classifies %s card %s by topic and clue-giving difficulty", (id, prompt, category, difficulty) => {
    const deck = applyEducationTopics(education.find((candidate) => candidate.id === id)!);
    expect(deck.cards.find((card) => card.prompt === prompt)).toMatchObject({ category, difficulty });
  });

  it("keeps existing authored categories, clues, answers and difficulty", () => {
    const deck = education.find((candidate) => candidate.id === "science-review")!;
    const tagged = applyEducationTopics(deck);
    expect(tagged.cards[0]).toBe(deck.cards[0]);
    const custom: Deck = {
      id: "science-review", name: "4th Grade Science Review", category: "Education",
      cards: [{ id: "custom", prompt: "Refraction", category: "Optics", difficulty: "easy", clue: "Bending light", answer: "Light bends" }],
    };
    expect(applyEducationTopics(custom)).toBe(custom);
  });

  it("does not rewrite other categories or add metadata to an unknown education deck", () => {
    for (const deck of builtInDecks.filter((candidate) => candidate.category !== "Education")) {
      expect(applyEducationTopics(deck)).toBe(deck);
      expect(builtInDecks.find(({ id }) => id === deck.id)).toEqual(deck);
    }
    const unknown: Deck = { id: "custom", name: "My lesson", category: "Education", cards: [{ id: "one", prompt: "Triangle", category: "My lesson" }] };
    expect(applyEducationTopics(unknown)).toBe(unknown);
  });
});
