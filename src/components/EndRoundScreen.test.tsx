import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { RoundResult } from "../types";
import { EndRoundScreen } from "./EndRoundScreen";

const result: RoundResult = {
  id: "round", completedAt: "2026-12-14T00:00:00Z", deckId: "math", deckName: "Math", durationSeconds: 60, gameMode: "quick", outcomes: [],
  correctCards: [{ id: "one", prompt: "Triangle", answer: "A three-sided shape" }],
  passedCards: [{ id: "two", prompt: "Square", clue: "Four equal sides" }],
};

describe("EndRoundScreen", () => {
  it("keeps answers and clues available when reviewing the round", () => {
    render(<EndRoundScreen result={result} onPlayAgain={vi.fn()} onChooseDeck={vi.fn()} onHome={vi.fn()} bestScore={3} />);
    expect(screen.getByText("Triangle")).toBeVisible();
    expect(screen.getByText(/A three-sided shape/)).toBeVisible();
    expect(screen.getByText("Square")).toBeVisible();
    expect(screen.getByText("Four equal sides")).toBeVisible();
    expect(screen.getByText(/1 passed · 2 cards played/)).toBeVisible();
  });

  it("continues to the next team instead of replaying during a team session", () => {
    const onNextRound = vi.fn();
    const onPlayAgain = vi.fn();
    render(<EndRoundScreen result={result} onPlayAgain={onPlayAgain} onChooseDeck={vi.fn()} onHome={vi.fn()} onNextRound={onNextRound} />);
    fireEvent.click(screen.getByRole("button", { name: "Next Team" }));
    expect(onNextRound).toHaveBeenCalledOnce();
    expect(onPlayAgain).not.toHaveBeenCalled();
    expect(screen.queryByRole("button", { name: "Play Again" })).not.toBeInTheDocument();
  });
});
