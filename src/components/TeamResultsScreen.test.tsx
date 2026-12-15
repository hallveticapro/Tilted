import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { RoundResult } from "../types";
import { createTeamSession } from "../services/teamSession";
import { TeamResultsScreen } from "./TeamResultsScreen";

function completedSession(scores: number[]) {
  const session = createTeamSession(scores.map((_, index) => ["Red", "Blue", "Green"][index]), scores.length, null);
  session.rounds = scores.map((score, index): RoundResult => ({
    id: `round-${index}`, completedAt: "2026-12-14T00:00:00Z", deckId: "deck", deckName: "Test Deck", durationSeconds: 60,
    gameMode: "teams", teamId: session.teams[index].id, teamName: session.teams[index].name,
    correctCards: Array.from({ length: score }, (_, card) => ({ id: `${index}-${card}`, prompt: `Card ${card}` })), passedCards: [], outcomes: [],
  }));
  return session;
}

describe("TeamResultsScreen", () => {
  it("recognizes every tied winner and shares their rank", () => {
    render(<TeamResultsScreen session={completedSession([5, 5, 2])} onHome={vi.fn()} onPlayAgain={vi.fn()} />);
    const result = screen.getByRole("region", { name: "Game result" });
    expect(within(result).getByText("It's a tie!")).toBeVisible();
    expect(within(result).getByRole("heading", { name: "Red & Blue" })).toBeVisible();
    const standings = screen.getByRole("list", { name: "Final standings" });
    expect(within(standings).getAllByLabelText("Place 1")).toHaveLength(2);
    expect(within(standings).getByLabelText("Place 3")).toBeVisible();
    expect(screen.queryByText("The winners")).not.toBeInTheDocument();
  });

  it("reports a zero-score tie after both teams play", () => {
    render(<TeamResultsScreen session={completedSession([0, 0])} onHome={vi.fn()} onPlayAgain={vi.fn()} />);
    expect(screen.getByText("It's a tie!")).toBeVisible();
    expect(screen.getByRole("heading", { name: "Red & Blue" })).toBeVisible();
    expect(screen.getAllByLabelText("Place 1")).toHaveLength(2);
  });

  it("names only the highest-scoring team when the result is decisive", () => {
    render(<TeamResultsScreen session={completedSession([2, 5])} onHome={vi.fn()} onPlayAgain={vi.fn()} />);
    const result = screen.getByRole("region", { name: "Game result" });
    expect(within(result).getByRole("heading", { name: "Blue" })).toBeVisible();
    expect(within(result).queryByText("Red")).not.toBeInTheDocument();
    expect(screen.queryByText("It's a tie!")).not.toBeInTheDocument();
  });

  it("does not announce a winner before any rounds have been played", () => {
    const session = createTeamSession(["Red", "Blue"], 6, null);
    render(<TeamResultsScreen session={session} onHome={vi.fn()} onPlayAgain={vi.fn()} />);
    const result = screen.getByRole("region", { name: "Game result" });
    expect(within(result).getByText("No rounds played")).toBeVisible();
    expect(within(result).queryByRole("heading")).not.toBeInTheDocument();
  });
});
