import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DeckEditor } from "./DeckEditor";
import type { Deck } from "../types";
import { downloadText } from "../services/download";

vi.mock("../services/download", () => ({ downloadText: vi.fn() }));

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("DeckEditor", () => {
  it("filters the built-in starter list by category", () => {
    render(
      <DeckEditor customDecks={[]} onDecksChange={vi.fn()} onBack={vi.fn()} />,
    );

    const category = screen.getByRole("combobox", { name: "Starter category" });
    expect(category).toHaveValue("Education");
    const starterDecks = screen.getByRole("region", { name: "Starter Decks" });

    expect(within(starterDecks).getByRole("button", { name: /4th Grade Math Review/ })).toBeVisible();
    expect(within(starterDecks).queryByRole("button", { name: /Common Animals/ })).not.toBeInTheDocument();

    fireEvent.change(category, { target: { value: "Animals" } });

    expect(within(starterDecks).getByRole("button", { name: /Common Animals/ })).toBeVisible();
    expect(within(starterDecks).queryByRole("button", { name: /4th Grade Math Review/ })).not.toBeInTheDocument();
  });

  it("does not leave the editor when a deferred prompt edit is invalid", () => {
    vi.useFakeTimers();
    const onBack = vi.fn();
    const deck: Deck = { id: "deck-a", name: "A", cards: [{ id: "card-a", prompt: "Keep me" }] };
    render(<DeckEditor customDecks={[deck]} onDecksChange={vi.fn()} onBack={onBack} />);

    fireEvent.change(screen.getByDisplayValue("Keep me"), { target: { value: "" } });
    fireEvent.click(screen.getByRole("button", { name: "Done" }));

    expect(onBack).not.toHaveBeenCalled();
    expect(screen.getByText(/Every card needs a prompt/)).toBeVisible();
    vi.useRealTimers();
  });

  it("does not restore a deleted card into a different deck", () => {
    const onDecksChange = vi.fn();
    const decks: Deck[] = [
      { id: "deck-a", name: "Deck A", cards: [{ id: "a1", prompt: "Alpha" }, { id: "a2", prompt: "Able" }] },
      { id: "deck-b", name: "Deck B", cards: [{ id: "b1", prompt: "Beta" }] },
    ];
    render(<DeckEditor customDecks={decks} onDecksChange={onDecksChange} onBack={vi.fn()} />);

    fireEvent.click(screen.getAllByRole("button", { name: "Delete" })[0]);
    fireEvent.click(screen.getByRole("button", { name: "Deck B 1 card" }));
    expect(screen.queryByRole("button", { name: "Undo" })).not.toBeInTheDocument();
    expect(screen.queryByDisplayValue("Alpha")).not.toBeInTheDocument();
  });

  it("restores one deleted card with Undo", () => {
    const deck: Deck = {
      id: "deck-a",
      name: "Deck A",
      cards: [
        { id: "a1", prompt: "Alpha" },
        { id: "a2", prompt: "Bravo" },
      ],
    };
    render(<DeckEditor customDecks={[deck]} onDecksChange={vi.fn()} onBack={vi.fn()} />);

    fireEvent.click(screen.getAllByRole("button", { name: "Delete" })[0]);

    expect(screen.getByText('Deleted "Alpha".')).toBeVisible();
    expect(screen.queryByDisplayValue("Alpha")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Undo" }));

    expect(screen.getByDisplayValue("Alpha")).toBeVisible();
    expect(screen.getByDisplayValue("Bravo")).toBeVisible();
  });

  it("restores bulk-deleted cards in their original order", () => {
    const deck: Deck = {
      id: "deck-a",
      name: "Deck A",
      cards: [
        { id: "a1", prompt: "Alpha" },
        { id: "a2", prompt: "Bravo" },
        { id: "a3", prompt: "Charlie" },
      ],
    };
    render(<DeckEditor customDecks={[deck]} onDecksChange={vi.fn()} onBack={vi.fn()} />);

    fireEvent.click(screen.getByRole("checkbox", { name: "Select Alpha" }));
    fireEvent.click(screen.getByRole("checkbox", { name: "Select Charlie" }));
    fireEvent.click(screen.getByRole("button", { name: "Delete Selected" }));

    expect(screen.getByText("Deleted 2 cards.")).toBeVisible();
    expect(screen.queryByDisplayValue("Alpha")).not.toBeInTheDocument();
    expect(screen.getByDisplayValue("Bravo")).toBeVisible();
    expect(screen.queryByDisplayValue("Charlie")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Undo" }));

    const promptInputs = screen
      .getAllByDisplayValue(/Alpha|Bravo|Charlie/)
      .map((input) => (input as HTMLInputElement).value);
    expect(promptInputs).toEqual(["Alpha", "Bravo", "Charlie"]);
  });

  it("keeps at least one card when bulk delete selects every card", () => {
    const deck: Deck = {
      id: "deck-a",
      name: "Deck A",
      cards: [
        { id: "a1", prompt: "Alpha" },
        { id: "a2", prompt: "Bravo" },
      ],
    };
    render(<DeckEditor customDecks={[deck]} onDecksChange={vi.fn()} onBack={vi.fn()} />);

    fireEvent.click(screen.getByRole("checkbox", { name: "Select Alpha" }));
    fireEvent.click(screen.getByRole("checkbox", { name: "Select Bravo" }));
    fireEvent.click(screen.getByRole("button", { name: "Delete Selected" }));

    expect(screen.getByText("Keep at least one card in the deck.")).toBeVisible();
    expect(screen.getByDisplayValue("Alpha")).toBeVisible();
    expect(screen.getByDisplayValue("Bravo")).toBeVisible();
  });

  it("keeps a deck intact when deck deletion is canceled", () => {
    const onDecksChange = vi.fn();
    const deck: Deck = {
      id: "deck-a",
      name: "Deck A",
      cards: [{ id: "a1", prompt: "Alpha" }],
    };
    render(<DeckEditor customDecks={[deck]} onDecksChange={onDecksChange} onBack={vi.fn()} />);

    fireEvent.click(screen.getByRole("button", { name: "Delete Deck" }));
    expect(screen.getByRole("alertdialog", { name: 'Delete "Deck A"?' })).toBeVisible();

    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));

    expect(screen.queryByRole("alertdialog", { name: 'Delete "Deck A"?' })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Deck A/ })).toBeVisible();
    expect(onDecksChange).not.toHaveBeenCalled();
  });
});

describe("DeckEditor draft safety", () => {
  const deck: Deck = { id: "deck-a", name: "My Deck", cards: [{ id: "card-a", prompt: "Alpha" }] };

  it("keeps a trailing space in the active input after autosave", async () => {
    vi.useFakeTimers();
    const onDecksChange = vi.fn();
    render(<DeckEditor customDecks={[deck]} onDecksChange={onDecksChange} onBack={vi.fn()} />);
    const promptInput = screen.getByDisplayValue("Alpha");
    fireEvent.change(promptInput, { target: { value: "Alpha " } });
    await act(async () => { await vi.advanceTimersByTimeAsync(350); });
    expect(promptInput).toHaveValue("Alpha ");
    expect(onDecksChange.mock.lastCall?.[0][0].cards[0].prompt).toBe("Alpha");
    fireEvent.change(promptInput, { target: { value: "Alpha Centauri" } });
    fireEvent.click(screen.getByRole("button", { name: "Done" }));
    expect(onDecksChange.mock.lastCall?.[0][0].cards[0].prompt).toBe("Alpha Centauri");
    vi.useRealTimers();
  });

  it("keeps a failed immediate save pending and retries it before leaving", () => {
    const storageWrite = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("Full", "QuotaExceededError");
    });
    const onBack = vi.fn();
    const onDecksChange = vi.fn();
    render(<DeckEditor customDecks={[deck]} onDecksChange={onDecksChange} onBack={onBack} />);
    fireEvent.click(screen.getByRole("button", { name: "Add Card" }));
    expect(screen.getByDisplayValue("New card")).toBeVisible();
    expect(screen.getByRole("button", { name: "Export Draft" })).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Done" }));
    expect(onBack).not.toHaveBeenCalled();
    storageWrite.mockRestore();
    fireEvent.click(screen.getByRole("button", { name: "Done" }));
    expect(onBack).toHaveBeenCalledOnce();
    expect(onDecksChange.mock.lastCall?.[0][0].cards.map((card: { prompt: string }) => card.prompt)).toEqual(["Alpha", "New card"]);
  });


  it("exports the complete unsaved draft when storage is full", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("Full", "QuotaExceededError");
    });
    render(<DeckEditor customDecks={[deck]} onDecksChange={vi.fn()} onBack={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Add Card" }));
    fireEvent.change(screen.getByDisplayValue("New card"), { target: { value: "Draft prompt" } });
    fireEvent.click(screen.getByRole("button", { name: "Done" }));
    fireEvent.click(screen.getByRole("button", { name: "Export Draft" }));
    const [json, filename] = vi.mocked(downloadText).mock.lastCall!;
    expect(filename).toBe("tilted-deck-draft.json");
    expect(JSON.parse(json)[0].cards.map((card: { prompt: string }) => card.prompt)).toEqual(["Alpha", "Draft prompt"]);
  });

  it("saves an in-progress valid edit when the page is hidden", () => {
    vi.useFakeTimers();
    const onDecksChange = vi.fn();
    render(<DeckEditor customDecks={[deck]} onDecksChange={onDecksChange} onBack={vi.fn()} />);
    fireEvent.change(screen.getByDisplayValue("Alpha"), { target: { value: "New prompt" } });
    fireEvent(window, new Event("pagehide"));
    expect(onDecksChange.mock.lastCall?.[0][0].cards[0].prompt).toBe("New prompt");
    vi.useRealTimers();
  });

  it("warns on browser navigation only while a draft is unsaved", () => {
    vi.useFakeTimers();
    render(<DeckEditor customDecks={[deck]} onDecksChange={vi.fn()} onBack={vi.fn()} />);
    const beforeEditing = new Event("beforeunload", { cancelable: true });
    fireEvent(window, beforeEditing);
    expect(beforeEditing.defaultPrevented).toBe(false);
    fireEvent.change(screen.getByDisplayValue("Alpha"), { target: { value: "" } });
    const afterEditing = new Event("beforeunload", { cancelable: true });
    fireEvent(window, afterEditing);
    expect(afterEditing.defaultPrevented).toBe(true);
    vi.useRealTimers();
  });

  it("opens the requested deck and saves before playing it", () => {
    const onPlay = vi.fn();
    const nextDeck = { id: "deck-b", name: "Imported", cards: [{ id: "card-b", prompt: "Beta" }] };
    const onDecksChange = vi.fn();
    render(<DeckEditor customDecks={[deck, nextDeck]} initialDeckId="deck-b"
      onDecksChange={onDecksChange} onBack={vi.fn()} onPlay={onPlay} />);
    expect(screen.getByDisplayValue("Beta")).toBeVisible();
    expect(screen.queryByDisplayValue("Alpha")).not.toBeInTheDocument();
    fireEvent.change(screen.getByDisplayValue("Beta"), { target: { value: "Betelgeuse" } });
    fireEvent.click(screen.getByRole("button", { name: "Play Deck" }));
    expect(onPlay).toHaveBeenCalledWith("deck-b");
    expect(onDecksChange.mock.lastCall?.[0][1].cards[0].prompt).toBe("Betelgeuse");
  });

  it("blocks play while a prompt is invalid", () => {
    const onPlay = vi.fn();
    render(<DeckEditor customDecks={[deck]} onDecksChange={vi.fn()} onBack={vi.fn()} onPlay={onPlay} />);
    fireEvent.change(screen.getByDisplayValue("Alpha"), { target: { value: "" } });
    fireEvent.click(screen.getByRole("button", { name: "Play Deck" }));
    expect(onPlay).not.toHaveBeenCalled();
    expect(screen.getByRole("alert")).toHaveTextContent("Every card needs a prompt");
  });
});

describe("DeckEditor paging and imports", () => {
  function largeDeck(count: number): Deck {
    return { id: "large", name: "Large Deck", cards: Array.from({ length: count }, (_, index) => ({ id: `card-${index}`, prompt: `Prompt ${index + 1}` })) };
  }

  it("keeps large decks paged and reveals saved card details when requested", async () => {
    const deck = largeDeck(500);
    deck.cards[0] = { ...deck.cards[0], clue: "Visible clue", answer: "Helpful hint" };
    const onDecksChange = vi.fn();
    render(<DeckEditor customDecks={[deck]} onDecksChange={onDecksChange} onBack={vi.fn()} />);
    expect(screen.getAllByRole("textbox", { name: "Prompt" })).toHaveLength(30);
    expect(screen.queryByLabelText("Visible Clue")).not.toBeInTheDocument();
    fireEvent.click(screen.getAllByText(/Clue, hint & category/)[0]);
    const clue = await screen.findByLabelText("Visible Clue");
    expect(clue).toHaveValue("Visible clue");
    expect(clue).toHaveAccessibleDescription("Shown with the prompt in review mode.");
    expect(screen.getByLabelText("Optional Hint")).toHaveValue("Helpful hint");
    fireEvent.change(clue, { target: { value: "Changed clue" } });
    fireEvent.click(screen.getByRole("button", { name: "Done" }));
    expect(onDecksChange.mock.lastCall?.[0][0].cards[0].clue).toBe("Changed clue");
  });

  it("jumps directly to a matching hint on page 17 without filtering or changing the deck", () => {
    const deck = largeDeck(500);
    deck.cards[499].answer = "Crème brûlée";
    const onChange = vi.fn();
    render(<DeckEditor customDecks={[deck]} onDecksChange={onChange} onBack={vi.fn()} />);
    const search = screen.getByRole("searchbox", { name: "Find a card" });
    fireEvent.change(search, { target: { value: "creme-brulee" } });
    fireEvent.click(screen.getByRole("button", { name: "Card 500 Prompt 500" }));
    expect(screen.getByDisplayValue("Prompt 500")).toHaveFocus();
    expect(screen.getByDisplayValue("Prompt 499")).toBeVisible();
    expect(screen.getByText("Page 17 of 17")).toBeVisible();
    expect(search).toHaveValue("");
    fireEvent.change(search, { target: { value: "creme" } });
    search.focus();
    fireEvent.keyDown(search, { key: "Enter" });
    expect(screen.getByDisplayValue("Prompt 500")).toHaveFocus();
    expect(onChange).not.toHaveBeenCalled();
  });

  it("returns to the original missing field across deck and page changes", () => {
    const onBack = vi.fn();
    const original = largeDeck(500);
    const other = { ...largeDeck(1), id: "other", name: "Geography" };
    render(<DeckEditor customDecks={[original, other]} onDecksChange={vi.fn()} onBack={onBack} />);
    const search = screen.getByRole("searchbox", { name: "Find a card" });
    fireEvent.change(search, { target: { value: "Prompt 500" } });
    fireEvent.keyDown(search, { key: "Enter" });
    fireEvent.change(screen.getByDisplayValue("Prompt 500"), { target: { value: " " } });
    fireEvent.click(screen.getByRole("button", { name: /Geography/ }));
    fireEvent.click(screen.getByRole("button", { name: "Done" }));
    expect(onBack).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Go to missing field" }));
    const blank = screen.getByRole("textbox", { name: "Prompt", description: "Enter a prompt to save this card." });
    expect(blank).toHaveFocus();
    expect(blank).toHaveAccessibleDescription("Enter a prompt to save this card.");
    expect(screen.getByText("Page 17 of 17")).toBeVisible();
    fireEvent.change(blank, { target: { value: "Fixed" } });
    fireEvent.click(screen.getByRole("button", { name: "Done" }));
    expect(onBack).toHaveBeenCalledOnce();
  });

  it("shows and focuses an added card on its new page", () => {
    render(<DeckEditor customDecks={[largeDeck(30)]} onDecksChange={vi.fn()} onBack={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Add Card" }));
    expect(screen.getByText("Page 2 of 2")).toBeVisible();
    expect(screen.getByDisplayValue("New card")).toHaveFocus();
  });

  it("returns to a populated page when the last card on a page is deleted", () => {
    render(<DeckEditor customDecks={[largeDeck(31)]} onDecksChange={vi.fn()} onBack={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Next Cards" }));
    fireEvent.click(screen.getByRole("button", { name: "Delete" }));
    expect(screen.getByDisplayValue("Prompt 1")).toBeVisible();
    expect(screen.getByDisplayValue("Prompt 30")).toBeVisible();
  });

  it("starts a newly created deck on its first page", () => {
    render(<DeckEditor customDecks={[largeDeck(31)]} onDecksChange={vi.fn()} onBack={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Next Cards" }));
    fireEvent.click(screen.getByRole("button", { name: "New" }));
    expect(screen.getByDisplayValue("Your first card")).toBeVisible();
    expect(screen.queryByText("Page 2 of 2")).not.toBeInTheDocument();
  });

  it("moves a card across a page boundary without losing it", () => {
    const onDecksChange = vi.fn();
    render(<DeckEditor customDecks={[largeDeck(31)]} onDecksChange={onDecksChange} onBack={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Move Prompt 30 Down" }));
    expect(screen.getByText("Page 2 of 2")).toBeVisible();
    expect(screen.getByDisplayValue("Prompt 30")).toHaveFocus();
    expect(onDecksChange.mock.lastCall?.[0][0].cards.slice(-2).map((card: { prompt: string }) => card.prompt)).toEqual(["Prompt 31", "Prompt 30"]);
  });

  it("rejects an oversized paste instead of importing its truncated beginning", () => {
    render(<DeckEditor customDecks={[largeDeck(1)]} onDecksChange={vi.fn()} onBack={vi.fn()} />);
    fireEvent.click(screen.getByText("Paste Cards"));
    const area = screen.getByLabelText("Prompts, one per line");
    fireEvent.change(area, { target: { value: "Existing text" } });
    expect(fireEvent.paste(area, { clipboardData: { getData: () => "x".repeat(500_000) } })).toBe(false);
    expect(area).toHaveValue("Existing text");
    expect(screen.getByRole("alert")).toHaveTextContent("Nothing pasted");
    fireEvent.change(area, { target: { value: "Shorter" } });
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("preserves a pasted list when it would exceed the deck limit", () => {
    render(<DeckEditor customDecks={[largeDeck(499)]} onDecksChange={vi.fn()} onBack={vi.fn()} />);
    fireEvent.click(screen.getByText("Paste Cards"));
    fireEvent.change(screen.getByLabelText("Prompts, one per line"), { target: { value: "New one\nNew two" } });
    fireEvent.click(screen.getByRole("button", { name: "Add Pasted Cards" }));
    expect(screen.getByLabelText("Prompts, one per line")).toHaveValue("New one\nNew two");
    expect(screen.getByRole("alert")).toHaveTextContent("room for 1 more card");
    expect(screen.queryByDisplayValue("New one")).not.toBeInTheDocument();
  });
});

describe("DeckEditor concurrent tabs", () => {
  const deck: Deck = { id: "deck-a", name: "Original", cards: [{ id: "card-a", prompt: "Original prompt" }] };
  const changedDeck: Deck = { ...deck, name: "Changed elsewhere", cards: [{ id: "card-a", prompt: "Saved elsewhere" }] };


  it("leaves newer saved decks intact when an old draft is unmounted", () => {
    localStorage.setItem("tilted.customDecks.v1", JSON.stringify([deck]));
    const { unmount } = render(<DeckEditor customDecks={[deck]} onDecksChange={vi.fn()} onBack={vi.fn()} />);
    fireEvent.change(screen.getByDisplayValue("Original prompt"), { target: { value: "Local draft" } });
    localStorage.setItem("tilted.customDecks.v1", JSON.stringify([changedDeck]));
    unmount();
    expect(JSON.parse(localStorage.getItem("tilted.customDecks.v1")!)[0].cards[0].prompt).toBe("Saved elsewhere");
  });

  it("keeps another tab's changes and retains this tab's conflicting draft", () => {
    localStorage.setItem("tilted.customDecks.v1", JSON.stringify([deck]));
    const onBack = vi.fn();
    render(<DeckEditor customDecks={[deck]} onDecksChange={vi.fn()} onBack={onBack} />);
    fireEvent.change(screen.getByDisplayValue("Original prompt"), { target: { value: "Local draft" } });
    localStorage.setItem("tilted.customDecks.v1", JSON.stringify([changedDeck]));
    fireEvent.click(screen.getByRole("button", { name: "Done" }));
    expect(onBack).not.toHaveBeenCalled();
    expect(screen.getByDisplayValue("Local draft")).toBeVisible();
    expect(JSON.parse(localStorage.getItem("tilted.customDecks.v1")!)[0].name).toBe("Changed elsewhere");
    expect(screen.getByRole("button", { name: "Export Draft" })).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Load Saved Decks" }));
    const dialog = screen.getByRole("alertdialog", { name: "Load saved decks?" });
    fireEvent.click(within(dialog).getByRole("button", { name: "Cancel" }));
    expect(screen.getByDisplayValue("Local draft")).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Load Saved Decks" }));
    fireEvent.click(within(screen.getByRole("alertdialog")).getByRole("button", { name: "Load Saved Decks" }));
    expect(screen.getByDisplayValue("Saved elsewhere")).toBeVisible();
    expect(screen.queryByDisplayValue("Local draft")).not.toBeInTheDocument();
  });
});


describe("DeckEditor recovery backup", () => {
  it("keeps the recovery backup until discarding is confirmed", () => {
    localStorage.setItem("tilted.customDecks.recovery.v1", "preserved original");
    render(<DeckEditor customDecks={[]} onDecksChange={vi.fn()} onBack={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Discard Backup" }));
    fireEvent.click(within(screen.getByRole("alertdialog")).getByRole("button", { name: "Cancel" }));
    expect(localStorage.getItem("tilted.customDecks.recovery.v1")).toBe("preserved original");
    fireEvent.click(screen.getByRole("button", { name: "Discard Backup" }));
    fireEvent.click(within(screen.getByRole("alertdialog")).getByRole("button", { name: "Discard Backup" }));
    expect(localStorage.getItem("tilted.customDecks.recovery.v1")).toBeNull();
  });
});

describe("workshop backup and escape paths", () => {
  const original: Deck = { id: "deck", name: "Original", cards: [{ id: "one", prompt: "Keep this" }] };

  it("starts from the stored revision if the app's previous snapshot was stale", () => {
    const fresh = { ...original, name: "Newer version" };
    localStorage.setItem("tilted.customDecks.v1", JSON.stringify([fresh]));
    render(<DeckEditor customDecks={[original]} onDecksChange={vi.fn()} onBack={vi.fn()} />);
    expect(screen.getByLabelText("Deck Name")).toHaveValue("Newer version");
    fireEvent.click(screen.getByRole("button", { name: "Add Card" }));
    expect(JSON.parse(localStorage.getItem("tilted.customDecks.v1")!)[0].name).toBe("Newer version");
  });

  it("lets a player leave only after confirming they want to discard a failed draft", () => {
    const saved = JSON.stringify([original]);
    localStorage.setItem("tilted.customDecks.v1", saved);
    const writes = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("No space"); });
    const onBack = vi.fn();
    const editor = render(<DeckEditor customDecks={[original]} onDecksChange={vi.fn()} onBack={onBack} />);
    fireEvent.click(screen.getByRole("button", { name: "Add Card" }));
    fireEvent.click(screen.getByRole("button", { name: "Discard Draft" }));
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onBack).not.toHaveBeenCalled();
    expect(screen.getByDisplayValue("New card")).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Discard Draft" }));
    fireEvent.click(within(screen.getByRole("alertdialog")).getByRole("button", { name: "Discard Draft" }));
    expect(onBack).toHaveBeenCalledOnce();
    writes.mockRestore();
    editor.unmount();
    expect(localStorage.getItem("tilted.customDecks.v1")).toBe(saved);
  });

  it("allows a damaged original and a previous backup to be downloaded separately", () => {
    localStorage.setItem("tilted.customDecks.v1", "{newer");
    localStorage.setItem("tilted.customDecks.recovery.v1", "{older");
    render(<DeckEditor customDecks={[]} onDecksChange={vi.fn()} onBack={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Download Original Data" }));
    expect(downloadText).toHaveBeenLastCalledWith("{newer", "tilted-original-data.json", "application/json");
    fireEvent.click(screen.getByRole("button", { name: "Download Recovery Backup" }));
    expect(downloadText).toHaveBeenLastCalledWith("{older", "tilted-custom-decks-recovery.json", "application/json");
  });

  it("retains the backup controls if removing storage fails", () => {
    localStorage.setItem("tilted.customDecks.recovery.v1", "original");
    vi.spyOn(Storage.prototype, "removeItem").mockImplementation(() => { throw new Error("Denied"); });
    render(<DeckEditor customDecks={[]} onDecksChange={vi.fn()} onBack={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Discard Backup" }));
    fireEvent.click(within(screen.getByRole("alertdialog")).getByRole("button", { name: "Discard Backup" }));
    expect(screen.getByRole("alert")).toHaveTextContent("could not be removed");
    expect(screen.getByRole("button", { name: "Download Recovery Backup" })).toBeVisible();
  });

  it("reads a file without committing it until the import is confirmed", async () => {
    const onChange = vi.fn();
    render(<DeckEditor customDecks={[original]} onDecksChange={onChange} onBack={vi.fn()} />);
    const input = screen.getByLabelText("Choose a deck or library file");
    const file = { size: 128, text: () => Promise.resolve(JSON.stringify(original)) };
    fireEvent.change(input, { target: { files: [file] } });
    const preview = await screen.findByRole("alertdialog", { name: "Add “Original Copy”?" });
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.click(within(preview).getByRole("button", { name: "Cancel" }));
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.change(input, { target: { files: [file] } });
    fireEvent.click(await screen.findByRole("button", { name: "Import Deck" }));
    expect(onChange.mock.lastCall?.[0]).toMatchObject([original, { name: "Original Copy" }]);
    expect(onChange.mock.lastCall?.[0][1].id).not.toBe(original.id);
  });

  it("rejects oversized files before loading their contents", () => {
    const text = vi.fn();
    const onChange = vi.fn();
    render(<DeckEditor customDecks={[]} onDecksChange={onChange} onBack={vi.fn()} />);
    fireEvent.change(screen.getByLabelText("Choose a deck or library file"), {
      target: { files: [{ size: 17 * 1024 * 1024, text }] },
    });
    expect(screen.getByRole("alert")).toHaveTextContent("16 MB");
    expect(text).not.toHaveBeenCalled();
    expect(onChange).not.toHaveBeenCalled();
  });
});
