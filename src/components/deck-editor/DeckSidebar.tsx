import { useEffect, useState } from "react";
import type { Deck } from "../../types";
import { BackupFile } from "./BackupFile";

interface DeckSidebarProps {
  allCategories: string;
  workingDecks: Deck[];
  selectedDeckId: string;
  seedCategories: string[];
  seedCategory: string;
  visibleSeedDecks: Deck[];
  onAddDeck: () => void;
  onCopyDeck: (deck: Deck) => void;
  onExportLibrary: () => void;
  onRestore: (decks: Deck[]) => boolean;
  onSelectDeck: (deckId: string) => void;
  onSelectSeedCategory: (category: string) => void;
}

export function DeckSidebar({
  allCategories,
  workingDecks,
  selectedDeckId,
  seedCategories,
  seedCategory,
  visibleSeedDecks,
  onAddDeck,
  onCopyDeck,
  onExportLibrary,
  onRestore,
  onSelectDeck,
  onSelectSeedCategory,
}: DeckSidebarProps) {
  const [startersOpen, setStartersOpen] = useState(workingDecks.length === 0);
  useEffect(() => {
    if (selectedDeckId) setStartersOpen(false);
  }, [selectedDeckId]);
  return (
    <aside className="editor-sidebar panel">
      <div className="section-heading">
        <h2>Your Decks</h2>
        <button className="button button--small button--primary" type="button" onClick={onAddDeck}>
          New
        </button>
      </div>
      <div className="library-files">
        <BackupFile onRestore={onRestore} />
        {workingDecks.length > 0 && <button className="button button--small button--ghost" type="button" onClick={onExportLibrary}>
          Export Library
        </button>}
      </div>
      {workingDecks.length === 0 && <p className="muted">Create a deck or copy a starter.</p>}
      <div className="editor-deck-list">{workingDecks.map((deck) => (
        <button
          className={`editor-deck-link ${selectedDeckId === deck.id ? "is-selected" : ""}`}
          key={deck.id}
          aria-current={selectedDeckId === deck.id ? "true" : undefined}
          type="button"
          onClick={() => onSelectDeck(deck.id)}
        >
          <span>{deck.name}</span>{" "}
          <small>{deck.cards.length} {deck.cards.length === 1 ? "card" : "cards"}</small>
        </button>
      ))}</div>
      <details className="editor-starters" open={startersOpen} onToggle={(event) => setStartersOpen(event.currentTarget.open)}>
      <summary>Copy a Starter</summary>
      {startersOpen && <>
      <label>
        <span className="field-label">Starter category</span>
        <select value={seedCategory} onChange={(event) => onSelectSeedCategory(event.target.value)}>
          {[allCategories, ...seedCategories].map((category) => <option key={category}>{category}</option>)}
        </select>
      </label>
      <section className="starter-decks" aria-label="Starter Decks">
        <p className="muted starter-decks__count">
          {visibleSeedDecks.length} {visibleSeedDecks.length === 1 ? "deck" : "decks"}
        </p>
        {visibleSeedDecks.map((deck) => (
          <button className="editor-deck-link" key={deck.id} type="button" onClick={() => onCopyDeck(deck)}>
            {deck.name}
            <small>Make Editable Copy</small>
          </button>
        ))}
      </section>
      </>}
      </details>
    </aside>
  );
}
