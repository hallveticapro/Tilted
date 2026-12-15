import { useEffect, useId, useRef } from "react";
import type { WorkshopFocus } from "./useDeckWorkshop";
import type { Deck } from "../../types";

interface DeckDetailsPanelProps {
  selectedDeck: Deck;
  focus: WorkshopFocus | null;
  shareMessage: string | null;
  onDeleteDeck: (deck: Deck) => void;
  onExportCsv: () => void;
  onExportJson: () => void;
  onShareDeck: () => void;
  onUpdateDeck: (partial: Partial<Deck>, deferred?: boolean) => void;
}

export function DeckDetailsPanel({
  selectedDeck,
  focus,
  shareMessage,
  onDeleteDeck,
  onExportCsv,
  onExportJson,
  onShareDeck,
  onUpdateDeck,
}: DeckDetailsPanelProps) {
  const name = useRef<HTMLInputElement>(null);
  const errorId = useId();
  const missingName = !selectedDeck.name.trim();
  useEffect(() => {
    if (focus && "deckName" in focus) name.current?.focus();
  }, [focus]);
  return (
    <section className="panel stack workshop-details">
      <div className="workshop-details__fields">
      <label>
        <span className="field-label">Deck Name</span>
        <input
          maxLength={100}
          ref={name} aria-label="Deck Name" required aria-invalid={missingName} aria-describedby={missingName ? errorId : undefined}
          value={selectedDeck.name}
          onChange={(event) => onUpdateDeck({ name: event.target.value }, true)}
        />
        {missingName && <small className="workshop-field-error" id={errorId}>Name this deck to save it.</small>}
      </label>
      <label>
        <span className="field-label">Optional Category</span>
        <input
          maxLength={100}
          value={selectedDeck.category ?? ""}
          onChange={(event) => onUpdateDeck({ category: event.target.value }, true)}
        />
      </label>
      <label className="workshop-details__description">
        <span className="field-label">Optional Description</span>
        <textarea
          maxLength={500}
          value={selectedDeck.description ?? ""}
          onChange={(event) => onUpdateDeck({ description: event.target.value }, true)}
        />
      </label>
      </div>
      <details className="workshop-details__tools" open>
      <summary>Share, export & manage</summary>
      <div className="button-row">
        <button className="button button--secondary" type="button" onClick={onExportJson}>
          Export JSON
        </button>
        <button className="button button--secondary" type="button" onClick={onExportCsv}>
          Export CSV
        </button>
        <button className="button button--secondary" type="button" onClick={onShareDeck}>
          Share Deck
        </button>
        <button className="button button--danger" type="button" onClick={() => onDeleteDeck(selectedDeck)}>
          Delete Deck
        </button>
      </div>
      <p className="muted share-message">
        Share links include the full deck content. Only share classroom decks with people who should
        be able to see every prompt and hint.
      </p>
      {shareMessage && <p role="status" className="muted share-message">{shareMessage}</p>}
      </details>
    </section>
  );
}
