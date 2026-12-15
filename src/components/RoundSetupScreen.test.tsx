import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { Deck, RoundSettings } from "../types";
import { RoundSetupScreen } from "./RoundSetupScreen";

const deck: Deck = {
  id: "deck",
  name: "Starter",
  cards: [
    { id: "one", prompt: "One", category: "Numbers", difficulty: "easy" },
    { id: "two", prompt: "Two", category: "Numbers", difficulty: "medium" },
  ],
};

const settings: RoundSettings = {
  deckId: deck.id,
  durationSeconds: 60,
  motionEnabled: true,
  reverseTilt: false,
  tiltThreshold: 40,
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

describe("RoundSetupScreen", () => {
  it("keeps advanced controls collapsed until requested", () => {
    render(
      <RoundSetupScreen
        deck={deck}
        settings={settings}
        motionError={null}
        onSettingsChange={vi.fn()}
        onStartRound={vi.fn()}
        onContinueWithoutMotion={vi.fn()}
        onChooseDeck={vi.fn()}
        onTestMotion={vi.fn()}
      />,
    );

    expect(screen.getByRole("group", { name: "Play Style" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Tilt On" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Tilt Off" })).toBeVisible();
    expect(screen.getByRole("group", { name: "Round Length" })).toBeVisible();
    expect(screen.getByRole("checkbox", { name: "Use Sound Effects" })).toBeVisible();
    expect(screen.getByRole("checkbox", { name: "Use Vibration" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Start Round" })).toBeVisible();

    expect(screen.queryByRole("checkbox", { name: "Reverse Tilt Directions" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Test Motion Controls" })).not.toBeInTheDocument();
    expect(screen.queryByRole("group", { name: "Tilt Sensitivity" })).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Difficulty")).not.toBeInTheDocument();
    expect(screen.queryByText(/Motion access will be requested/)).not.toBeInTheDocument();

    const advancedToggle = screen.getByRole("button", { name: "Advanced Settings" });
    expect(advancedToggle).toHaveAttribute("aria-expanded", "false");

    fireEvent.click(advancedToggle);

    expect(screen.getByRole("button", { name: "Advanced Settings" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
    expect(screen.getByRole("checkbox", { name: "Reverse Tilt Directions" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Test Motion Controls" })).toBeVisible();
    expect(screen.getByRole("group", { name: "Tilt Sensitivity" })).toBeVisible();
    expect(screen.getByLabelText("Difficulty")).toBeVisible();
    expect(screen.getByText(/Motion access will be requested/)).toBeVisible();
  });
});

it("offers one reset when a filter excludes every card", () => {
  const change = vi.fn();
  render(<RoundSetupScreen deck={deck} settings={{ ...settings, difficultyFilter: "hard" }}
    motionError={null} onSettingsChange={change} onStartRound={vi.fn()} onChooseDeck={vi.fn()}
    onContinueWithoutMotion={vi.fn()} onTestMotion={vi.fn()} />);
  expect(screen.getByRole("button", { name: "Start Round" })).toBeDisabled();
  fireEvent.click(screen.getByRole("button", { name: "Reset filters" }));
  expect(change).toHaveBeenCalledWith(settings);
});

it("keeps a muted player's music preference and prevents preview playback", () => {
  render(<RoundSetupScreen deck={deck} settings={{ ...settings, soundEnabled: false, musicEnabled: true }}
    motionError={null} onSettingsChange={vi.fn()} onStartRound={vi.fn()} onChooseDeck={vi.fn()}
    onContinueWithoutMotion={vi.fn()} onTestMotion={vi.fn()} />);
  fireEvent.click(screen.getByRole("button", { name: "Advanced Settings" }));
  expect(screen.getByRole("checkbox", { name: "Background Music" })).toBeChecked();
  expect(screen.getByRole("checkbox", { name: "Background Music" })).toBeDisabled();
  expect(screen.getByRole("button", { name: "Test sound" })).toBeDisabled();
  expect(screen.getByRole("slider", { name: "Volume" })).toBeDisabled();
});

it("keeps long subcategories readable and selectable without expanding the full list", () => {
  const longName = "Organisms in their environment";
  const change = vi.fn();
  render(<RoundSetupScreen deck={{ ...deck, cards: [{ ...deck.cards[0], category: longName }, deck.cards[1]] }}
    settings={settings} motionError={null} onSettingsChange={change} onStartRound={vi.fn()}
    onChooseDeck={vi.fn()} onContinueWithoutMotion={vi.fn()} onTestMotion={vi.fn()} />);
  fireEvent.click(screen.getByRole("button", { name: "Advanced Settings" }));
  expect(screen.getByText(longName)).not.toBeVisible();
  fireEvent.click(screen.getByText("Subcategory", { selector: "summary span" }));
  fireEvent.click(screen.getByRole("radio", { name: longName }));
  expect(change).toHaveBeenCalledWith({ ...settings, subcategoryFilter: longName });
});

it("keeps only useful controls and blocks combinations with no matches", () => {
  const props = {
    deck, settings, motionError: null, onSettingsChange: vi.fn(), onStartRound: vi.fn(),
    onChooseDeck: vi.fn(), onContinueWithoutMotion: vi.fn(), onTestMotion: vi.fn(),
  };
  const { rerender } = render(<RoundSetupScreen {...props} />);
  fireEvent.click(screen.getByRole("button", { name: "Advanced Settings" }));
  expect(screen.queryByLabelText("Subcategory")).not.toBeInTheDocument();
  expect(screen.queryByRole("option", { name: "Hard" })).not.toBeInTheDocument();
  rerender(<RoundSetupScreen {...props} deck={{ ...deck, cards: [deck.cards[0]] }} />);
  expect(screen.queryByLabelText("Difficulty")).not.toBeInTheDocument();
  expect(screen.queryByText("Card Filters")).not.toBeInTheDocument();
  const mixed = { ...deck, cards: [deck.cards[0], { ...deck.cards[1], category: "Geometry" }] };
  rerender(<RoundSetupScreen {...props} deck={mixed} settings={{ ...settings, subcategoryFilter: "Geometry" }} />);
  expect(screen.getByRole("option", { name: "Easy" })).toBeDisabled();
  expect(screen.getByRole("option", { name: "Medium" })).toBeEnabled();
  expect(screen.getByText("1 of 2 cards")).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: "Advanced Settings" }));
  expect(screen.getByText("Geometry")).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: "Reset filters" }));
  expect(props.onSettingsChange).toHaveBeenCalledWith(settings);
});
