import { useState } from "react";
import type { Card } from "../../types";
import { searchText } from "../../utils/searchText";
import { Icon } from "../Icon";

interface CardFinderProps {
  cards: Card[];
  onJump: (index: number) => void;
}

export function CardFinder({ cards, onJump }: CardFinderProps) {
  const [query, setQuery] = useState("");
  const term = searchText(query);
  const matches = term ? cards.flatMap((card, index) =>
    [card.prompt, card.clue, card.answer, card.category].some((field) => field && searchText(field).includes(term))
      ? [index] : []) : [];
  const jump = (index: number) => {
    setQuery("");
    onJump(index);
  };
  return (
    <div className="card-finder">
      <label>
        <Icon name="search" />
        <input aria-label="Find a card" type="search" placeholder="Find a prompt, clue or hint" value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.nativeEvent.isComposing && matches.length) jump(matches[0]);
          }} />
      </label>
      {term && <>
        <p className="muted" role="status">{matches.length === 0 ? "No cards found."
          : matches.length > 6 ? `First 6 of ${matches.length} matches. Type more to narrow the list.`
          : `${matches.length} ${matches.length === 1 ? "match" : "matches"}`}</p>
        {matches.slice(0, 6).map((index) => (
          <button className="card-finder__match" key={cards[index].id} type="button" onClick={() => jump(index)}>
            <strong>Card {index + 1}</strong>{" "}<span>{cards[index].prompt}</span><Icon name="arrow" />
          </button>
        ))}
      </>}
    </div>
  );
}
