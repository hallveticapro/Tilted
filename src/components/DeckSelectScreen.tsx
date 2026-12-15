import { useId, useMemo, useRef, useState } from "react";
import { searchText } from "../utils/searchText";
import type { Deck } from "../types";
import { CategoryScroller } from "./CategoryScroller";
import { DeckArt } from "./DeckArt";
import { Icon } from "./Icon";
import { ScreenLayout } from "./ScreenLayout";
import "../styles/decks.css";

export interface DeckView {
  category: string;
  query: string;
}

interface DeckSelectScreenProps {
  builtInDecks: Deck[];
  customDecks: Deck[];
  onSelect: (deckId: string) => void;
  onBack: () => void;
  onEditDecks: () => void;
  favoriteDeckIds: string[];
  classroomOnly: boolean;
  recentDeckIds: string[];
  onClassroomOnlyChange: (value: boolean) => void;
  onToggleFavorite: (deckId: string) => void;
  onSelectMixed: (decks: Deck[], label: string) => void;
  initialView?: DeckView;
  onRemember?: (view: DeckView) => void;
  teamGame?: boolean;
}

function DeckCard({
  deck, favorite, recent, onSelect, onToggleFavorite,
}: {
  deck: Deck;
  favorite: boolean;
  recent: boolean;
  onSelect: (id: string) => void;
  onToggleFavorite: (id: string) => void;
}) {
  const descriptionId = useId();
  const labels = [...new Set([deck.subject, deck.ageRange, deck.classroomSafe && "Classroom safe", recent && "Recently played"].filter(Boolean))];
  return (
    <article className="deck-card-shell">
      <button className="deck-card" type="button" aria-label={deck.name} aria-describedby={descriptionId} onClick={() => onSelect(deck.id)}>
        <span className="deck-card__heading">
          <DeckArt deck={deck} />
          <span>
            <span className="deck-card__type">{deck.builtIn ? deck.category : "Custom deck"}</span>
            <strong>{deck.name}</strong>
          </span>
        </span>
        <span className="deck-card__description" id={descriptionId}>{deck.description || deck.category || "Your custom guessing deck."}</span>
        {labels.length > 0 && (
          <span className="deck-card__metadata">
            {labels.map((label) => <span key={String(label)}>{label}</span>)}
          </span>
        )}
      </button>
      <button
        className="favorite-button"
        type="button"
        aria-label={`${favorite ? "Remove" : "Add"} ${deck.name} ${favorite ? "from" : "to"} favorites`}
        aria-pressed={favorite}
        onClick={() => onToggleFavorite(deck.id)}
      >
        <Icon name="star" />
      </button>
    </article>
  );
}

export function DeckSelectScreen({
  builtInDecks, customDecks, onSelect, onBack, onEditDecks, favoriteDeckIds, classroomOnly,
  recentDeckIds: historyIds, onClassroomOnlyChange, onToggleFavorite, onSelectMixed, initialView, onRemember, teamGame,
}: DeckSelectScreenProps) {
  const available = useMemo(
    () => builtInDecks.filter((deck) => !classroomOnly || deck.classroomSafe !== false),
    [builtInDecks, classroomOnly],
  );
  const categories = useMemo(() => Array.from(new Set(
    available.map((deck) => deck.category).filter((category): category is string => Boolean(category)),
  )), [available]);
  const [category, setCategory] = useState(initialView?.category ?? categories[0] ?? "All");
  const [query, setQuery] = useState(initialView?.query ?? "");
  const [searchOpen, setSearchOpen] = useState(Boolean(initialView?.query));
  const searchButton = useRef<HTMLButtonElement>(null);
  const focusSearch = useRef(false);
  const visibleIds = new Set([...available, ...customDecks].map(({ id }) => id));
  const recentDeckIds = historyIds.filter((id) => visibleIds.has(id)).slice(0, 6);
  const tabs = [
    "All", ...(customDecks.length ? ["Your Decks"] : []), ...(favoriteDeckIds.length ? ["Favorites"] : []),
    ...(recentDeckIds.length ? ["Recent"] : []), ...categories,
  ];
  const selected = tabs.includes(category) ? category : categories[0] ?? "All";
  const search = searchText(query);
  const special = selected === "Favorites" || selected === "Recent";
  const matches = (deck: Deck) => {
    if (search) {
      return searchText([deck.name, deck.category, deck.description, deck.subject, deck.ageRange,
        ...(deck.tags ?? [])].join(" ")).includes(search);
    }
    if (selected === "Favorites") return favoriteDeckIds.includes(deck.id);
    if (selected === "Recent") return recentDeckIds.includes(deck.id);
    return !deck.builtIn || selected === "All" || deck.category === selected;
  };
  const builtIns = available.filter(matches);
  const custom = customDecks.filter(matches);
  const candidates = search || special || selected === "All" || selected === "Your Decks" ? [...builtIns, ...custom] : builtIns;
  if (selected === "Recent" && !search) {
    candidates.sort((a, b) => recentDeckIds.indexOf(a.id) - recentDeckIds.indexOf(b.id));
  }
  const title = search ? "Search Results" : selected === "All" ? "All Built-In Decks" : selected;
  const combined = Boolean(search) || special || selected === "Your Decks";

  const closeSearch = () => {
    setQuery("");
    setSearchOpen(false);
    requestAnimationFrame(() => searchButton.current?.focus());
  };
  const remember = () => onRemember?.({ category: selected, query });
  const choose = (deckId: string) => {
    remember();
    onSelect(deckId);
  };
  const renderDeck = (deck: Deck) => (
    <DeckCard key={deck.id} deck={deck} favorite={favoriteDeckIds.includes(deck.id)}
      recent={recentDeckIds.includes(deck.id)} onSelect={choose} onToggleFavorite={onToggleFavorite} />
  );
  const manage = (
    <button className="button button--small" type="button" onClick={() => { remember(); onEditDecks(); }}>
      <Icon name="cards" /> Manage Decks
    </button>
  );
  return (
    <ScreenLayout title="Choose a Deck" eyebrow={teamGame ? "Team game" : "Quick round"} className="library"
      actions={<button className="button button--ghost" type="button" onClick={onBack}><Icon name="back" /> Home</button>}>
      <CategoryScroller ariaLabel="Deck Categories" categories={tabs} selectedCategory={selected}
        onSelect={(value) => { setCategory(value); setQuery(""); setSearchOpen(false); }} />
      <section className="deck-toolbar" aria-label="Deck Tools">
        {searchOpen ? (
          <div className="deck-search">
            <Icon name="search" />
            <input aria-label="Search Decks" ref={(input) => {
              if (input && focusSearch.current) {
                input.focus();
                focusSearch.current = false;
              }
            }} type="search" placeholder="Search Decks"
              value={query} onChange={(event) => setQuery(event.target.value)}
              onKeyDown={(event) => { if (event.key === "Escape") closeSearch(); }} />
            <button type="button" aria-label="Close Deck Search" onClick={closeSearch}><Icon name="close" /></button>
          </div>
        ) : (
          <button ref={searchButton} className="button button--small deck-search-button" type="button"
            aria-label="Search Decks" aria-expanded="false" onClick={() => { focusSearch.current = true; setSearchOpen(true); }}>
            <Icon name="search" /> Search
          </button>
        )}
        <label className="deck-safe-toggle">
          <input type="checkbox" checked={classroomOnly} onChange={(event) => onClassroomOnlyChange(event.target.checked)} />
          <span>Classroom-safe decks only</span>
        </label>
        <div className="deck-toolbar__actions">
          <button className="button button--small button--primary" type="button" disabled={!candidates.length}
            onClick={() => choose(candidates[Math.floor(Math.random() * candidates.length)].id)}>
            <Icon name="die" /> Surprise Me
          </button>
          {builtIns.length > 1 && (
            <button className="button button--small button--secondary" type="button" aria-describedby="mixed-category-help"
              onClick={() => { remember(); onSelectMixed(builtIns, search ? "Search Results" : selected); }}>
              <Icon name="shuffle" /> Play Mixed Category
            </button>
          )}
        </div>
      </section>
      {builtIns.length > 1 && (
        <p className="deck-mixed-help" id="mixed-category-help">
          Mixed category combines visible built-in decks into one round.
        </p>
      )}
      <div className="section-heading">
        <h2>{title}</h2>
        {selected === "Your Decks" && !search ? manage : (
          <span className="deck-count" aria-live="polite">
            {combined ? candidates.length : builtIns.length} {(combined ? candidates : builtIns).length === 1 ? "deck" : "decks"}
          </span>
        )}
      </div>
      {!candidates.length && (
        <div className="empty-state">
          <h2>{search ? "No decks found" : "No decks to show"}</h2>
          <p>{search ? "Try another title, subject or grade." : "Try another category or check the classroom filter."}</p>
          {search && <button className="button button--small" type="button" onClick={closeSearch}>Clear search</button>}
        </div>
      )}
      <section className="deck-grid" aria-label={combined && custom.length ? (builtIns.length ? title : "Custom Decks") : "Built-In Decks"}>
        {(combined ? candidates : builtIns).map(renderDeck)}
      </section>
      {!combined && (
        <>
          <div className="section-heading"><h2>Your Decks</h2>{manage}</div>
          {custom.length ? (
            <section className="deck-grid" aria-label="Custom Decks">{custom.map(renderDeck)}</section>
          ) : (
            <p className="empty-state">Create a deck for your next round or copy a starter in the workshop.</p>
          )}
        </>
      )}
    </ScreenLayout>
  );
}
