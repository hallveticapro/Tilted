import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { playCue } from "../services/audio";
import type { Deck, RoundSettings } from "../types";
import { GameScreen } from "./GameScreen";
import { shuffleCards } from "../services/dealCards";

vi.mock("../services/audio", async (load) => ({
  ...await load<typeof import("../services/audio")>(),
  playCue: vi.fn(),
}));

const deck: Deck = {
  id: "test-deck",
  name: "Tiny Deck",
  cards: [{ id: "only-card", prompt: "A push or pull", answer: "Force" }],
};

const settings: RoundSettings = {
  deckId: deck.id,
  durationSeconds: 30,
  motionEnabled: false,
  reverseTilt: false,
  tiltThreshold: 25,
  sensitivityPreset: "standard",
  soundEnabled: true,
  vibrationEnabled: true,
  gameplayStyle: "forehead",
  difficultyFilter: "all",
  subcategoryFilter: "",
  cycleDeck: false,
  passLimit: null,
  fullscreenEnabled: false,
};

describe("GameScreen", () => {
  beforeEach(() => {
    vi.mocked(playCue).mockClear();
  });

  it("shows a visible clue below the title without revealing a hint", () => {
    render(
      <GameScreen
        deck={{ id: "songs", name: "Songs", cards: [{ id: "song", prompt: "Touch", clue: "One of your five senses." }] }}
        settings={settings}
        motionStatus="off"
        motionAction={null}
        onRoundEnd={vi.fn()}
        onQuit={vi.fn()}
      />,
    );
    const title = screen.getByRole("heading", { name: "Touch" });
    expect(title.nextElementSibling).toHaveTextContent("One of your five senses.");
    expect(screen.queryByRole("button", { name: "Reveal Hint" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Pause" }));
    expect(screen.queryByText("One of your five senses.")).not.toBeInTheDocument();
  });

  it("updates the same live region and scrolls a new card or pause menu back into view", () => {
    render(
      <GameScreen
        deck={{ ...deck, cards: [...deck.cards, { id: "next", prompt: "A change in speed" }] }}
        settings={settings}
        motionStatus="off"
        motionAction={null}
        onRoundEnd={vi.fn()}
        onQuit={vi.fn()}
      />,
    );

    const prompt = screen.getByRole("heading");
    const first = prompt.textContent;
    const live = prompt.closest<HTMLElement>('[aria-live="polite"]')!;
    live.scrollTop = 50;
    fireEvent.keyDown(window, { key: "Escape" });
    expect(live).toContainElement(screen.getByRole("heading", { name: "Round Paused" }));
    expect(live.scrollTop).toBe(0);
    fireEvent.click(screen.getByRole("button", { name: "Resume" }));
    live.scrollTop = 50;
    fireEvent.click(screen.getByRole("button", { name: "Pass" }));
    expect(screen.getByRole("heading").textContent).not.toBe(first);
    expect(live).toContainElement(screen.getByRole("heading"));
    expect(live.scrollTop).toBe(0);
  });

  it("creates a fresh randomized card order for every round", () => {
    const cards = [
      { id: "one", prompt: "One" },
      { id: "two", prompt: "Two" },
      { id: "three", prompt: "Three" },
      { id: "four", prompt: "Four" },
    ];
    const random = vi
      .spyOn(Math, "random")
      .mockReturnValueOnce(0)
      .mockReturnValueOnce(0)
      .mockReturnValueOnce(0)
      .mockReturnValueOnce(0.99)
      .mockReturnValueOnce(0.99)
      .mockReturnValueOnce(0.99);

    expect(shuffleCards(cards).map(({ id }) => id)).toEqual(["two", "three", "four", "one"]);
    expect(shuffleCards(cards).map(({ id }) => id)).toEqual(["one", "two", "three", "four"]);
    expect(cards.map(({ id }) => id)).toEqual(["one", "two", "three", "four"]);

    random.mockRestore();
  });

  it("records a correct card and completes a one-card round", () => {
    vi.useFakeTimers();
    const onRoundEnd = vi.fn();
    render(
      <GameScreen
        deck={deck}
        settings={settings}
        motionStatus="off"
        motionAction={null}
        onRoundEnd={onRoundEnd}
        onQuit={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: /correct/i }));
    expect(screen.getByRole("status")).toHaveTextContent("Correct!");
    expect(screen.getByRole("button", { name: "Correct" })).toHaveAttribute("aria-disabled", "true");
    expect(screen.getByRole("status")).toHaveClass("feedback-flash--correct");
    expect(playCue).toHaveBeenCalledWith("correct");
    act(() => vi.advanceTimersByTime(500));

    expect(onRoundEnd).toHaveBeenCalledTimes(1);
    expect(onRoundEnd.mock.calls[0][0].correctCards).toEqual([deck.cards[0]]);
    expect(onRoundEnd.mock.calls[0][0].passedCards).toEqual([]);
    vi.useRealTimers();
  });

  it("supports keyboard shortcuts and answer reveal", () => {
    vi.useFakeTimers();
    const onRoundEnd = vi.fn();
    render(
      <GameScreen
        deck={deck}
        settings={settings}
        motionStatus="off"
        motionAction={null}
        onRoundEnd={onRoundEnd}
        onQuit={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: /reveal hint/i }));
    expect(screen.getByText(/hint:/i)).toHaveTextContent("Force");
    expect(screen.getByRole("region", { name: "Current card" })).toHaveFocus();
    fireEvent.keyDown(window, { key: "ArrowLeft" });
    expect(screen.getByRole("status")).toHaveTextContent("Pass");
    expect(screen.getByRole("status")).toHaveClass("feedback-flash--pass");
    expect(playCue).toHaveBeenCalledWith("pass");
    act(() => vi.advanceTimersByTime(500));

    expect(onRoundEnd.mock.calls[0][0].passedCards).toEqual([deck.cards[0]]);
    vi.useRealTimers();
  });

  it("locks rapid input while feedback is visible", () => {
    vi.useFakeTimers();
    const onRoundEnd = vi.fn();
    render(
      <GameScreen
        deck={{
          id: "two-card-deck",
          name: "Two Cards",
          cards: [
            { id: "first", prompt: "First" },
            { id: "second", prompt: "Second" },
          ],
        }}
        settings={settings}
        motionStatus="off"
        motionAction={null}
        onRoundEnd={onRoundEnd}
        onQuit={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: /correct/i }));
    fireEvent.click(screen.getByRole("button", { name: /correct/i }));
    fireEvent.keyDown(window, { key: "ArrowRight" });
    expect(screen.getByText("Score").nextElementSibling).toHaveTextContent("1");
    expect(onRoundEnd).not.toHaveBeenCalled();

    act(() => vi.advanceTimersByTime(500));
    fireEvent.click(screen.getByRole("button", { name: /correct/i }));
    act(() => vi.advanceTimersByTime(500));
    expect(onRoundEnd.mock.calls[0][0].correctCards).toHaveLength(2);
    vi.useRealTimers();
  });

  it("respects muted sound feedback", () => {
    render(
      <GameScreen
        deck={deck}
        settings={{ ...settings, soundEnabled: false }}
        motionStatus="off"
        motionAction={null}
        onRoundEnd={vi.fn()}
        onQuit={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: /correct/i }));
    expect(playCue).not.toHaveBeenCalled();
  });

  it("hides fallback buttons for active motion until the menu is opened", () => {
    render(
      <GameScreen
        deck={deck}
        settings={{ ...settings, motionEnabled: true }}
        motionStatus="calibrated"
        motionAction={null}
        onRoundEnd={vi.fn()}
        onQuit={vi.fn()}
      />,
    );

    expect(screen.queryByRole("region", { name: "Card Actions" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Show Controls" }));
    expect(screen.getByRole("region", { name: "Card Actions" })).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Hide Controls" }));
    expect(screen.queryByRole("region", { name: "Card Actions" })).not.toBeInTheDocument();
  });

  it("shows a quit option inside the compact paused card", () => {
    const onQuit = vi.fn();
    render(
      <GameScreen
        deck={deck}
        settings={settings}
        motionStatus="off"
        motionAction={null}
        onRoundEnd={vi.fn()}
        onQuit={onQuit}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Pause" }));
    expect(screen.getByRole("heading", { name: "Round Paused" })).toBeVisible();
    expect(screen.queryByRole("region", { name: "Card Actions" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Quit Round" }));
    expect(onQuit).toHaveBeenCalledTimes(1);
  });

  it("scales extra-long custom prompts down to stay inside the card", () => {
    render(
      <GameScreen
        deck={{
          id: "long-prompt",
          name: "Custom",
          cards: [
            {
              id: "long-card",
              prompt:
                "Describe this intentionally very long custom prompt without letting the card overflow the viewport",
            },
          ],
        }}
        settings={settings}
        motionStatus="off"
        motionAction={null}
        onRoundEnd={vi.fn()}
        onQuit={vi.fn()}
      />,
    );

    expect(screen.getByRole("heading")).toHaveClass("game-card__prompt--extra-long");
  });
});

describe("round invariants", () => {
  it("never loses or duplicates a card during shuffle", () => {
    for (let length = 0; length <= 500; length += 5) {
      const cards = Array.from({ length }, (_, id) => id);
      const shuffled = shuffleCards(cards);
      expect(shuffled.sort((a, b) => a - b)).toEqual(cards);
      expect(new Set(shuffled).size).toBe(length);
    }
  });

  it("ignores auto-repeat and stops exactly at the pass limit during cycling", () => {
    vi.useFakeTimers();
    try {
      const finish = vi.fn();
      render(<GameScreen deck={deck} settings={{ ...settings, cycleDeck: true, passLimit: 3 }}
        motionStatus="off" motionAction={null} onRoundEnd={finish} onQuit={vi.fn()} />);
      for (let index = 0; index < 3; index++) {
        fireEvent.keyDown(window, { key: "ArrowRight", repeat: true });
        fireEvent.keyDown(window, { key: "ArrowLeft" });
        fireEvent.click(screen.getByRole("button", { name: "Correct" }));
        act(() => vi.advanceTimersByTime(500));
      }
      act(() => vi.advanceTimersByTime(30000));
      expect(finish).toHaveBeenCalledOnce();
      expect(finish.mock.calls[0][0]).toMatchObject({
        correctCards: [],
        passedCards: [deck.cards[0], deck.cards[0], deck.cards[0]],
      });
    } finally {
      vi.useRealTimers();
    }
  });

  it("avoids repeating the boundary card across shuffles when there is a choice", () => {
    vi.useFakeTimers();
    const random = vi.spyOn(Math, "random").mockReturnValueOnce(0).mockReturnValue(0.99);
    try {
      render(<GameScreen deck={{ ...deck, cards: [...deck.cards, { id: "new", prompt: "Second" }] }}
        settings={{ ...settings, cycleDeck: true }} motionStatus="off" motionAction={null}
        onRoundEnd={vi.fn()} onQuit={vi.fn()} />);
      for (let index = 0; index < 5; index++) {
        const prompt = screen.getByRole("heading").textContent;
        fireEvent.keyDown(window, { key: "ArrowRight" });
        act(() => vi.advanceTimersByTime(500));
        expect(screen.getByRole("heading").textContent).not.toBe(prompt);
      }
    } finally {
      random.mockRestore();
      vi.useRealTimers();
    }
  });
});

it("can undo a score and pass across a shuffle without losing the current card", () => {
  vi.useFakeTimers();
  try {
    const finish = vi.fn();
    render(<GameScreen deck={{ ...deck, cards: [...deck.cards, { id: "b", prompt: "Other" }] }}
      settings={{ ...settings, cycleDeck: true }} motionStatus="off" motionAction={null}
      onRoundEnd={finish} onQuit={vi.fn()} />);
    const click = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
    const prompt = () => screen.getByRole("heading").textContent;
    const score = (name: string) => { click(name); act(() => vi.advanceTimersByTime(500)); };
    const first = prompt();
    score("Correct");
    const second = prompt();
    score("Pass");
    const third = prompt();
    click("Pause");
    expect(screen.getByRole("button", { name: "Resume" })).toHaveFocus();
    const undo = screen.getByRole("button", { name: "Undo last" });
    undo.focus();
    click("Undo last");
    expect(undo).toHaveFocus();
    click("Undo last");
    expect(screen.getByRole("button", { name: "Resume" })).toHaveFocus();
    expect(screen.queryByRole("button", { name: "Undo last" })).not.toBeInTheDocument();
    click("Resume");
    expect(screen.getByRole("button", { name: "Pause" })).toHaveFocus();
    expect(prompt()).toBe(first);
    score("Pass");
    expect(prompt()).toBe(second);
    score("Correct");
    expect(prompt()).toBe(third);
    act(() => vi.advanceTimersByTime(30000));
    expect(finish).toHaveBeenCalledOnce();
    expect(finish.mock.calls[0][0].outcomes).toMatchObject([
      { card: { prompt: first }, outcome: "pass" },
      { card: { prompt: second }, outcome: "correct" },
    ]);
  } finally {
    vi.useRealTimers();
  }
});
