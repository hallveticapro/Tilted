import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { RoundResult } from "../types";
import { HistoryScreen } from "./HistoryScreen";

const round: RoundResult = {
  id: "round-1",
  completedAt: "2026-06-07T12:00:00.000Z",
  deckId: "deck",
  deckName: "Review Deck",
  durationSeconds: 60,
  gameMode: "quick",
  outcomes: [],
  correctCards: [{ id: "card-1", prompt: "Alpha" }],
  passedCards: [],
};

describe("HistoryScreen", () => {
  it("labels the first round and counts distinct practiced decks", () => {
    const props = { onClear: vi.fn(), onBack: vi.fn() };
    const view = render(<HistoryScreen {...props} history={[round]} />);
    expect(screen.getByText("Round")).toBeVisible();
    expect(screen.getByText("Correct guess")).toBeVisible();
    expect(screen.getByText("Deck played")).toBeVisible();
    view.rerender(<HistoryScreen {...props} history={[round, { ...round, id: "round-2" }]} />);
    expect(screen.getByText("Rounds")).toBeVisible();
    expect(screen.getByText("Correct guesses")).toBeVisible();
    expect(screen.getByText("Deck played")).toBeVisible();
  });

  it("keeps history intact when clear history is canceled", () => {
    const onClear = vi.fn();
    render(<HistoryScreen history={[round]} onClear={onClear} onBack={vi.fn()} />);

    fireEvent.click(screen.getByRole("button", { name: "Clear history" }));
    expect(screen.getByRole("alertdialog", { name: "Clear all round history?" })).toBeVisible();

    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));

    expect(screen.queryByRole("alertdialog", { name: "Clear all round history?" })).not.toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Round history" })).toBeVisible();
    expect(screen.getByText("Review Deck")).toBeVisible();
    expect(onClear).not.toHaveBeenCalled();
  });

  it("reviews cards on demand without exposing team or player names", () => {
    render(<HistoryScreen history={[{ ...round, gameMode: "teams", teamName: "Private team", playerName: "Private player", passedCards: [{ id: "two", prompt: "Beta", clue: "A useful clue" }] }]} onClear={vi.fn()} onBack={vi.fn()} />);
    expect(screen.queryByText("Alpha")).not.toBeInTheDocument();
    expect(screen.queryByText("Private team")).not.toBeInTheDocument();
    expect(screen.queryByText("Private player")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Review cards from Review Deck/ }));
    expect(screen.getByText("Alpha")).toBeVisible();
    expect(screen.getByText("Beta")).toBeVisible();
    expect(screen.getByText("A useful clue")).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: /Hide cards from Review Deck/ }));
    expect(screen.queryByText("Alpha")).not.toBeInTheDocument();
  });

  it("keeps the round review usable when a legacy date is invalid", () => {
    render(<HistoryScreen history={[{ ...round, completedAt: "unknown" }]} onClear={vi.fn()} onBack={vi.fn()} />);
    expect(screen.getByText("Date unavailable")).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: /Review cards from Review Deck/ }));
    expect(screen.getByText("Alpha")).toBeVisible();
  });
});
