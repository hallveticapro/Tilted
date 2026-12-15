import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as audio from "./services/audio";
import { canUseBrowserStorage } from "./services/safeStorage";
import { createDeckShareUrl } from "./services/deckSharing";
import App from "./App";
import type { Deck } from "./types";

vi.mock("./services/safeStorage", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./services/safeStorage")>();
  return {
    ...actual,
    canUseBrowserStorage: vi.fn(actual.canUseBrowserStorage),
  };
});

const originalInnerWidth = window.innerWidth;
const originalInnerHeight = window.innerHeight;
const originalDeviceOrientationEvent = window.DeviceOrientationEvent;
const originalDeviceMotionEvent = window.DeviceMotionEvent;

async function openScreens(name: string) {
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name }));
    await vi.dynamicImportSettled();
  });
}

function setViewport(width: number, height: number) {
  Object.defineProperty(window, "innerWidth", { configurable: true, value: width });
  Object.defineProperty(window, "innerHeight", { configurable: true, value: height });
  fireEvent(window, new Event("resize"));
}

describe("App landscape gate", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.mocked(canUseBrowserStorage).mockReturnValue(true);
  });

  afterEach(() => {
    setViewport(originalInnerWidth, originalInnerHeight);
    Object.defineProperty(window, "DeviceOrientationEvent", {
      configurable: true,
      value: originalDeviceOrientationEvent,
    });
    Object.defineProperty(window, "DeviceMotionEvent", {
      configurable: true,
      value: originalDeviceMotionEvent,
    });
    vi.useRealTimers();
    vi.mocked(canUseBrowserStorage).mockReset();
    window.history.replaceState(null, "", "/");
  });

  it("directs portrait players to rotate before a button-only round", async () => {
    setViewport(390, 844);
    render(<App />);

    await openScreens("Quick Round");
    fireEvent.click(screen.getByRole("button", { name: "4th Grade Math Review" }));
    fireEvent.click(screen.getByRole("button", { name: "Tilt Off" }));
    fireEvent.click(screen.getByRole("button", { name: "Start Round" }));

    expect(screen.getByRole("heading", { name: "Turn your phone sideways" })).toBeVisible();
    expect(screen.getByText("Rotate to landscape to start the round.")).toBeVisible();
    expect(screen.getByText(/Disable Portrait Orientation Lock/)).toBeVisible();

    setViewport(844, 390);
    expect(screen.getByText("Ready?")).toBeVisible();
    expect(screen.queryByText(/Down = Correct/)).not.toBeInTheDocument();

    act(() => vi.advanceTimersByTime(1000));
    act(() => vi.advanceTimersByTime(1000));
    act(() => vi.advanceTimersByTime(1000));

    expect(screen.getByRole("region", { name: "Card Actions" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Correct" })).toBeVisible();
  });

  it("remembers the player's control choice across visits in both directions", async () => {
    for (const next of ["Tilt Off", "Tilt On"]) {
      const view = render(<App />);
      await openScreens("Quick Round");
      fireEvent.click(screen.getByRole("button", { name: "4th Grade Math Review" }));
      const choice = screen.getByRole("button", { name: next, pressed: false });
      fireEvent.click(choice);
      expect(choice).toHaveAttribute("aria-pressed", "true");
      view.unmount();
    }

    render(<App />);
    await openScreens("Quick Round");
    fireEvent.click(screen.getByRole("button", { name: "4th Grade Math Review" }));
    expect(screen.getByRole("button", { name: "Tilt On", pressed: true })).toBeVisible();
  });

  it("offers a button-only round when motion permission is denied", async () => {
    Object.defineProperty(window, "DeviceOrientationEvent", {
      configurable: true,
      value: class DeviceOrientationEvent {
        static requestPermission = vi.fn().mockResolvedValue("denied");
      },
    });
    Object.defineProperty(window, "DeviceMotionEvent", {
      configurable: true,
      value: class DeviceMotionEvent {},
    });
    setViewport(844, 390);
    const view = render(<App />);

    await openScreens("Quick Round");
    fireEvent.click(screen.getByRole("button", { name: "4th Grade Math Review" }));
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Start Round" }));
      await Promise.resolve();
    });

    const fallbackButton = screen.getByRole("button", { name: "Continue With Buttons" });
    expect(screen.getByText(/Motion permission was denied/)).toBeVisible();

    fireEvent.click(fallbackButton);
    expect(screen.getByText("Ready?")).toBeVisible();
    expect(screen.queryByText(/Down = Correct/)).not.toBeInTheDocument();

    view.unmount();
    render(<App />);
    await openScreens("Quick Round");
    fireEvent.click(screen.getByRole("button", { name: "4th Grade Math Review" }));
    expect(screen.getByRole("button", { name: "Tilt On", pressed: true })).toBeVisible();
  });

  it("shows the first Team Game phone-holder handoff after deck selection", async () => {
    setViewport(844, 390);
    render(<App />);

    await openScreens("Team Game");
    fireEvent.click(screen.getByRole("button", { name: "Choose a Deck" }));
    fireEvent.click(screen.getByRole("button", { name: "4th Grade Math Review" }));

    expect(screen.getByRole("heading", { name: "Team 1's turn" })).toBeVisible();
    expect(screen.getByText(/Hand the phone to/)).toHaveTextContent("Team 1");
  });

  it("plays one finish cue per turn and saves the finale for the end of a match", async () => {
    setViewport(844, 390);
    localStorage.setItem("tilted.customDecks.v1", JSON.stringify([
      { id: "one", name: "Fast finish", cards: [{ id: "single", prompt: "Comet" }] },
    ]));
    const cues = vi.spyOn(audio, "playCue");
    try {
      render(<App />);
      const click = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
      await openScreens("Team Game");
      fireEvent.change(screen.getByLabelText("Total rounds"), { target: { value: "2" } });
      click("Choose a Deck");
      click("Fast finish");
      for (const firstTurn of [true, false]) {
        click("Set Up Round");
        if (firstTurn) click("Tilt Off");
        click("Start Round");
        for (let step = 0; step < 3; step++) act(() => vi.advanceTimersByTime(1000));
        click(firstTurn ? "Correct" : "Pass");
        act(() => vi.advanceTimersByTime(500));
        if (firstTurn) click("Next Team");
      }
      expect(screen.getByRole("heading", { name: "Game Complete!" })).toBeVisible();
      expect(cues.mock.calls.flat().filter((cue) => cue === "finish" || cue === "finale"))
        .toEqual(["finish", "finale"]);
    } finally {
      cues.mockRestore();
    }
  });

  it("shows the storage banner on a non-home screen", async () => {
    vi.mocked(canUseBrowserStorage).mockReturnValue(false);
    render(<App />);

    await openScreens("Quick Round");

    expect(screen.getByRole("status")).toHaveTextContent(
      "Browser storage is unavailable. Custom decks and history will not survive a refresh.",
    );
  });

  it("hides the storage banner during active gameplay", async () => {
    vi.mocked(canUseBrowserStorage).mockReturnValue(false);
    setViewport(844, 390);
    render(<App />);

    await openScreens("Quick Round");
    expect(screen.getByText(/Browser storage is unavailable/)).toBeVisible();

    fireEvent.click(screen.getByRole("button", { name: "4th Grade Math Review" }));
    fireEvent.click(screen.getByRole("button", { name: "Tilt Off" }));
    fireEvent.click(screen.getByRole("button", { name: "Start Round" }));

    act(() => vi.advanceTimersByTime(1000));
    act(() => vi.advanceTimersByTime(1000));
    act(() => vi.advanceTimersByTime(1000));

    expect(screen.getByRole("region", { name: "Card Actions" })).toBeVisible();
    expect(screen.queryByText(/Browser storage is unavailable/)).not.toBeInTheDocument();
  });

  it("imports a valid shared deck into the editor and clears the URL hash", async () => {
    const sharedDeck: Deck = {
      id: "shared",
      name: "Shared Review",
      cards: [{ id: "shared-card", prompt: "Shared prompt" }],
    };
    window.history.replaceState(null, "", createDeckShareUrl(sharedDeck));

    render(<App />);

    expect(screen.getByLabelText("Shared deck import")).toHaveTextContent(
      'Import the shared deck "Shared Review Imported"?',
    );
    await openScreens("Import Shared Deck");

    expect(screen.getByRole("heading", { name: "Deck Workshop" })).toBeVisible();
    expect(screen.getByRole("button", { name: /Shared Review Imported/ })).toBeVisible();
    expect(window.location.hash).toBe("");
  });

  it("shows recoverable error copy for malformed shared deck links", () => {
    window.history.replaceState(null, "", "/#deck=%");

    render(<App />);

    expect(screen.getByRole("alert")).toHaveTextContent("That shared deck link could not be read.");
  });

  it("dismisses a shared deck import without importing and clears the URL hash", () => {
    const sharedDeck: Deck = {
      id: "shared",
      name: "Shared Review",
      cards: [{ id: "shared-card", prompt: "Shared prompt" }],
    };
    window.history.replaceState(null, "", createDeckShareUrl(sharedDeck));

    render(<App />);

    fireEvent.click(screen.getByRole("button", { name: "Dismiss" }));

    expect(screen.queryByRole("heading", { name: "Deck Workshop" })).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Shared deck import")).not.toBeInTheDocument();
    expect(window.location.hash).toBe("");
  });

  it("keeps the completed round when a portrait replay is canceled", async () => {
    setViewport(844, 390);
    localStorage.setItem("tilted.customDecks.v1", JSON.stringify([
      { id: "one", name: "Test sprint", cards: [{ id: "single", prompt: "Comet" }] },
    ]));
    render(<App />);
    const click = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
    await openScreens("Quick Round");
    click("Test sprint");
    click("Tilt Off");
    click("Start Round");
    for (let step = 0; step < 3; step++) act(() => vi.advanceTimersByTime(1000));
    click("Correct");
    act(() => vi.advanceTimersByTime(500));
    setViewport(390, 844);
    click("Play Again");
    click("Cancel");
    expect(screen.getByRole("heading", { name: "Round Complete!" })).toBeVisible();
    expect(screen.getByText("Comet")).toBeVisible();
    expect(JSON.parse(localStorage.getItem("tilted.roundHistory.v1") ?? "[]")).toHaveLength(1);
  });

  it("ignores a late motion permission after leaving setup", async () => {
    let resolvePermission!: (result: PermissionState) => void;
    const permission = new Promise<PermissionState>((resolve) => { resolvePermission = resolve; });
    Object.defineProperty(window, "DeviceOrientationEvent", {
      configurable: true,
      value: class { static requestPermission = () => permission; },
    });
    setViewport(844, 390);
    render(<App />);
    const click = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
    await openScreens("Quick Round");
    click("4th Grade Math Review");
    click("Start Round");
    click("Change Deck");
    await act(async () => { resolvePermission("granted"); });
    expect(screen.getByRole("heading", { name: "Choose a Deck" })).toBeVisible();
  });

  it("lets button-only players with rotation locked start in portrait", async () => {
    setViewport(390, 844);
    render(<App />);
    const click = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
    await openScreens("Quick Round");
    click("4th Grade Math Review");
    click("Tilt Off");
    click("Start Round");
    click("Play in portrait");
    for (let step = 0; step < 3; step++) act(() => vi.advanceTimersByTime(1000));
    expect(screen.getByRole("button", { name: "Correct" })).toBeVisible();
  });
});

describe("Workshop navigation", () => {
  const click = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
  const original = { id: "original", name: "First deck", cards: [{ id: "one", prompt: "Original" }] };
  beforeEach(() => {
    localStorage.setItem("tilted.customDecks.v1", JSON.stringify([original]));
  });
  afterEach(() => window.history.replaceState(null, "", "/"));

  it("opens the just-imported deck even when an older one already exists", async () => {
    window.history.replaceState(null, "", createDeckShareUrl({ ...original, name: "Fresh deck" }));
    render(<App />);
    await openScreens("Import Shared Deck");
    expect(screen.getByLabelText("Deck Name")).toHaveValue("Fresh deck Imported");
    click("Play Deck");
    expect(screen.getByRole("heading", { name: "Round Setup" })).toBeVisible();
    expect(screen.getByText("Fresh deck Imported")).toBeVisible();
  });

  it("returns to the picker that opened the workshop", async () => {
    render(<App />);
    await openScreens("Quick Round");
    click("Your Decks");
    click("Manage Decks");
    click("Done");
    expect(screen.getByRole("button", { name: "Your Decks" })).toHaveAttribute("aria-pressed", "true");
  });

  it("picks up a saved library change from another tab", async () => {
    render(<App />);
    await openScreens("Quick Round");
    localStorage.setItem("tilted.customDecks.v1", JSON.stringify([{ ...original, name: "New title" }]));
    fireEvent(window, new StorageEvent("storage", { key: "tilted.customDecks.v1" }));
    expect(screen.getByRole("button", { name: "New title" })).toBeVisible();
    expect(screen.queryByRole("button", { name: "First deck" })).not.toBeInTheDocument();
  });
});
