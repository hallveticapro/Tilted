import { memo, useEffect, useId, useRef, useState, type Dispatch, type SetStateAction } from "react";
import { MAX_CARDS_PER_DECK } from "../../services/deckStorage";
import type { Card, Deck, Difficulty } from "../../types";
import { CARD_PAGE_SIZE, type DeletedCardBatch, type WorkshopFocus } from "./useDeckWorkshop";
import { CardFinder } from "./CardFinder";

interface CardListSectionProps {
  bulkCategory: string;
  cardPage: number;
  deletedCards: DeletedCardBatch | null;
  focus: WorkshopFocus | null;
  onJump: (index: number) => void;
  pageCount: number;
  selectedCardIds: string[];
  selectedDeck: Deck;
  visibleCards: Card[];
  onAddCard: () => void;
  onBulkAssignCategory: () => void;
  onBulkDelete: () => void;
  onDeleteCard: (cardId: string) => void;
  onMoveCard: (cardId: string, direction: -1 | 1) => void;
  onSetBulkCategory: Dispatch<SetStateAction<string>>;
  onSetCardPage: Dispatch<SetStateAction<number>>;
  onToggleSelectedCard: (cardId: string) => void;
  onUndoDeleteCard: () => void;
  onUpdateCard: (cardId: string, partial: Partial<Card>, deferred?: boolean) => void;
}

interface CardEditorRowProps {
  card: Card;
  position: number;
  totalCards: number;
  selected: boolean;
  focus: WorkshopFocus | null;
  onToggleSelectedCard: CardListSectionProps["onToggleSelectedCard"];
  onUpdateCard: CardListSectionProps["onUpdateCard"];
  onDeleteCard: CardListSectionProps["onDeleteCard"];
  onMoveCard: CardListSectionProps["onMoveCard"];
}

const CardEditorRow = memo(function CardEditorRow({
  card, position, totalCards, selected, focus, onToggleSelectedCard,
  onUpdateCard, onDeleteCard, onMoveCard,
}: CardEditorRowProps) {
  const promptRef = useRef<HTMLInputElement>(null);
  const fieldId = useId();
  const [detailsOpen, setDetailsOpen] = useState(false);
  useEffect(() => {
    if (focus) {
      promptRef.current?.focus();
      promptRef.current?.select();
    }
  }, [focus]);
  return (
    <article className="card-editor panel">
      <div className="card-editor__heading">
        <label className="card-editor__select">
          <input aria-label={`Select ${card.prompt}`} type="checkbox" checked={selected}
            onChange={() => onToggleSelectedCard(card.id)} />
          <span className="card-editor__number">Card {position}</span>
        </label>
        <div className="card-editor__move">
          <button className="button button--small button--ghost" type="button"
            aria-label={`Move ${card.prompt} Up`} disabled={position === 1}
            onClick={() => onMoveCard(card.id, -1)}>↑</button>
          <button className="button button--small button--ghost" type="button"
            aria-label={`Move ${card.prompt} Down`} disabled={position === totalCards}
            onClick={() => onMoveCard(card.id, 1)}>↓</button>
          <button className="button button--small button--danger" type="button"
            disabled={totalCards === 1} onClick={() => onDeleteCard(card.id)}>Delete</button>
        </div>
      </div>
      <label className="card-editor__prompt">
        <span className="field-label">Prompt</span>
        <input ref={promptRef} aria-label="Prompt" value={card.prompt} maxLength={240} required
          aria-invalid={!card.prompt.trim()} aria-describedby={!card.prompt.trim() ? `${fieldId}-error` : undefined}
          onChange={(event) => onUpdateCard(card.id, { prompt: event.target.value })} />
        {!card.prompt.trim() && <small id={`${fieldId}-error`} className="workshop-field-error">Enter a prompt to save this card.</small>}
      </label>
      <details className="card-editor__details" onToggle={(event) => setDetailsOpen(event.currentTarget.open)}>
        <summary>Clue, hint & category{(card.clue || card.answer || card.category || card.difficulty) && <span className="card-editor__configured">Added</span>}</summary>
        {detailsOpen && <div className="card-editor__fields">
          <div>
            <label htmlFor={`${fieldId}-visible`} className="field-label">Visible Clue</label>
            <textarea id={`${fieldId}-visible`} aria-describedby={`${fieldId}-clue`} value={card.clue ?? ""} maxLength={500} rows={2}
              onChange={(event) => onUpdateCard(card.id, { clue: event.target.value })} />
            <small id={`${fieldId}-clue`} className="muted">Shown with the prompt in review mode.</small>
          </div>
          <div>
            <label htmlFor={`${fieldId}-hint`} className="field-label">Optional Hint</label>
            <textarea id={`${fieldId}-hint`} aria-describedby={`${fieldId}-answer`} value={card.answer ?? ""} maxLength={500} rows={2}
              onChange={(event) => onUpdateCard(card.id, { answer: event.target.value })} />
            <small id={`${fieldId}-answer`} className="muted">Revealed when the clue giver asks for a hint.</small>
          </div>
          <label>
            <span className="field-label">Category</span>
            <input value={card.category ?? ""} maxLength={100}
              onChange={(event) => onUpdateCard(card.id, { category: event.target.value })} />
          </label>
          <label>
            <span className="field-label">Difficulty</span>
            <select value={card.difficulty ?? ""}
              onChange={(event) => onUpdateCard(card.id, {
                difficulty: (event.target.value || undefined) as Difficulty | undefined,
              }, false)}>
              <option value="">Not Set</option>
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
            </select>
          </label>
        </div>}
      </details>
    </article>
  );
});

export function CardListSection({
  bulkCategory, cardPage, deletedCards, focus, onJump, pageCount, selectedCardIds, selectedDeck,
  visibleCards, onAddCard, onBulkAssignCategory, onBulkDelete, onDeleteCard, onMoveCard,
  onSetBulkCategory, onSetCardPage, onToggleSelectedCard, onUndoDeleteCard, onUpdateCard,
}: CardListSectionProps) {
  const firstPosition = cardPage * CARD_PAGE_SIZE + 1;
  return (
    <section className="stack workshop-cards" aria-label="Deck cards">
      <div className="section-heading">
        <div><h2>Cards <span className="workshop-count">{selectedDeck.cards.length}</span></h2>
          <p className="muted">{selectedDeck.cards.length === 1 ? "Your first prompt is ready to edit." : "Prompts appear in a shuffled order during play."}</p></div>
        <button className="button button--small button--primary" type="button" onClick={onAddCard}
          disabled={selectedDeck.cards.length >= MAX_CARDS_PER_DECK}>Add Card</button>
      </div>
      {deletedCards && (
        <div className="notice notice--warning undo-notice" role="status">
          <span>{deletedCards.cards.length === 1
            ? `Deleted "${deletedCards.cards[0].card.prompt}".`
            : `Deleted ${deletedCards.cards.length} cards.`}</span>
          <button className="button button--small button--secondary" type="button" onClick={onUndoDeleteCard}>Undo</button>
        </div>
      )}
      {selectedCardIds.length > 0 && (
        <div className="panel bulk-card-actions">
          <strong>{selectedCardIds.length} Selected</strong>
          <label><span className="field-label">Bulk Card Category</span>
            <input placeholder="Assign Category" value={bulkCategory} maxLength={100}
              onChange={(event) => onSetBulkCategory(event.target.value)} /></label>
          <button className="button button--small button--secondary" type="button" onClick={onBulkAssignCategory}>Assign Category</button>
          <button className="button button--small button--danger" type="button" onClick={onBulkDelete}>Delete Selected</button>
        </div>
      )}
      {pageCount > 1 && <CardFinder key={selectedDeck.id} cards={selectedDeck.cards} onJump={onJump} />}
      {pageCount > 1 && (
        <nav className="card-pagination" aria-label="Card pages">
          <button className="button button--small button--ghost" type="button" disabled={cardPage === 0}
            onClick={() => onSetCardPage((current) => current - 1)}>Previous Cards</button>
          <span className="muted" aria-live="polite">Page {cardPage + 1} of {pageCount}</span>
          <button className="button button--small button--ghost" type="button" disabled={cardPage + 1 >= pageCount}
            onClick={() => onSetCardPage((current) => current + 1)}>Next Cards</button>
        </nav>
      )}
      {visibleCards.map((card, index) => (
        <CardEditorRow key={card.id} card={card} position={firstPosition + index}
          totalCards={selectedDeck.cards.length} selected={selectedCardIds.includes(card.id)}
          focus={focus && "cardId" in focus && focus.cardId === card.id ? focus : null} onToggleSelectedCard={onToggleSelectedCard}
          onUpdateCard={onUpdateCard} onDeleteCard={onDeleteCard} onMoveCard={onMoveCard} />
      ))}
    </section>
  );
}
